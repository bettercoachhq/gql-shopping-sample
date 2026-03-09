import { Service } from 'typedi'
import type { CreateMessagePayload, GetMessagePayload } from '../domain/messages/dto'
import type { HelpContact, Message, MessagesListResponse } from '../domain/messages/message'
import type { LastMessage, PageInfo, User, UsersListResponse } from '../domain/users/User'
import MessageModel, { HelpContactModel } from '../entities/Messages'
import UserModel from '../entities/User'

@Service()
export class MessagesRepository {
    async sendMessage(payload: CreateMessagePayload): Promise<Message | null> {
        try {
            const message = await MessageModel.create({
                ...payload
            })

            // Ensure that the 'product' field is populated
            const result = message as unknown as Message
            return result
        } catch (error) {
            console.error(error)
            throw new Error('Failed to create message')
        }
    }

    async getUserMessages(payload: GetMessagePayload): Promise<MessagesListResponse> {
        const pageSize = 20
        try {
            const pathsToPopulate = ['users', 'sender', 'product']

            const messages = await MessageModel.find({
                users: {
                    $all: [payload.from, payload.to]
                }
            })
                .sort({ _id: -1 }) // Sort in descending order based on ObjectId
                .limit(pageSize + 1) // Fetch one additional post to determine hasNextPage
                .populate(pathsToPopulate.map((path) => ({ path })))
                .exec()

            const hasNextPage = messages.length > pageSize
            const edges = hasNextPage ? messages.slice(0, -1) : messages

            const endCursor = hasNextPage ? edges[edges.length - 1]._id.toHexString() : null

            const pageInfo: PageInfo = {
                endCursor: endCursor || null || undefined,
                hasNextPage,
                totalCount: await MessageModel.countDocuments()
            }

            return {
                messageList: edges.map((node: any) => node),
                pageInfo
            }
        } catch (error) {
            console.error(error)
            throw new Error('Failed to get messages')
        }
    }

    async getUserChatList(userId: string): Promise<UsersListResponse> {
        const pageSize = 20

        try {
            // Find all messages involving the current user
            const messages = await MessageModel.find({
                users: { $in: [userId] }
            })
                .sort({ _id: -1 })
                .populate('users sender')
                .exec()

            // Extract unique users from messages
            const uniqueUsers = new Set<string>()
            messages.forEach((message) => {
                message.users.forEach((user) => {
                    if (user._id.toString() !== userId) {
                        uniqueUsers.add(user._id.toString())
                    }
                })
            })

            // Retrieve user details for unique users
            const usersList = (await UserModel.find({
                _id: { $in: Array.from(uniqueUsers) }
            }).exec()) as unknown as User[]

            // Create a map to store the last message for each user and unread message count
            const userMessageDataMap = new Map<string, { lastMessage: LastMessage | undefined; unreadCount: number }>()
            messages.forEach((message) => {
                message.users.forEach((user) => {
                    if (user._id.toString() !== userId) {
                        const otherUserId = user._id.toString()
                        const userData = userMessageDataMap.get(otherUserId) || {
                            lastMessage: undefined,
                            unreadCount: 0
                        }

                        // Check if the message sender is not the current user and if the message is unread
                        if (message.sender._id.toString() !== userId && !message.read) {
                            userData.unreadCount++
                        }

                        // Check if last message exists or if the current message is more recent
                        if (!userData.lastMessage || message.createdAt > userData.lastMessage.createdAt) {
                            userData.lastMessage = {
                                content: message.message,
                                createdAt: message.createdAt,
                                owner: message.sender._id.toString() === userId,
                                read: message.read as boolean
                            }
                        }

                        userMessageDataMap.set(otherUserId, userData)
                    }
                })
            })

            // Assign last message and unread count to each user
            usersList.forEach((user) => {
                const userData = userMessageDataMap.get(user._id?.toString() as string)
                if (userData) {
                    user.lastMessage = userData.lastMessage
                    user.unreadCount = userData.unreadCount
                }
            })

            // Sort users based on the last message timestamp
            usersList.sort((a, b) => {
                const lastMessageA = a.lastMessage?.createdAt || new Date(0) // Default to the epoch date if lastMessageA is undefined
                const lastMessageB = b.lastMessage?.createdAt || new Date(0) // Default to the epoch date if lastMessageB is undefined
                return lastMessageB.getTime() - lastMessageA.getTime() // Sort in descending order (latest first)
            })

            const hasNextPage = usersList?.length > pageSize
            const edges = hasNextPage ? usersList.slice(0, -1) : usersList
            const endCursor = hasNextPage ? edges[edges.length - 1].lastMessage?.createdAt?.toISOString() || null : null

            const pageInfo: PageInfo = {
                endCursor: endCursor || null || undefined,
                hasNextPage,
                totalCount: uniqueUsers.size
            }

            return {
                usersList,
                pageInfo
            }
        } catch (error) {
            console.error(error)
            throw new Error('Failed to get user chat list')
        }
    }

    async addHelpContact(contact: string): Promise<HelpContact> {
        try {
            const contactRes = await HelpContactModel.create({
                contact
            })
            const result = contactRes as unknown as HelpContact
            return result
        } catch (error) {
            console.error(error)
            throw new Error('Failed to add help contact')
        }
    }

    async markAsRead(from: string, to: string): Promise<string> {
        console.log(from, to)
        try {
            // Update messages where the sender is 'from', the recipient is 'to', and the sender is not the current user
            const updatedMessages = await MessageModel.updateMany(
                {
                    users: { $all: [from, to] },
                    sender: { $ne: from }, // Exclude messages where the sender is 'from'
                    read: false // Update only unread messages
                },
                {
                    $set: { read: true }
                }
            )

            console.log(updatedMessages)
            return 'ok' // Assuming updatedMessages is of type Message[]
        } catch (error) {
            console.error(error)
            throw new Error('Failed to update messages')
        }
    }
}
