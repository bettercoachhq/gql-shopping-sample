import type { Server } from 'node:http'
import { type Socket, Server as SocketIOServer } from 'socket.io'
import UserModel from '../entities/User'
import { FE_URL } from '../utils/Secret'

// Define a map to store online users
const onlineUsers = new Map()

export default function initializeChatSocket(httpServer: Server): void {
    const io = new SocketIOServer(httpServer, {
        cors: {
            origin: FE_URL,
            methods: ['GET', 'POST']
        }
    })

    io.on('connection', (socket: Socket) => {
        socket.on('add-user', async (userId: string) => {
            console.log('userAdded', userId)
            onlineUsers.set(userId, socket.id)
            onlineUsers.forEach((value, key) => {
                if (value === socket.id) {
                    // Emit event to notify frontend about user's disconnection
                    io.emit('user-connected', key)
                }
            })
            await UserModel.findOneAndUpdate({ _id: userId }, { lastOnline: new Date() })
        })

        socket.on('create_inquiry', async (data) => {
            const recipientSocketId = onlineUsers.get(data.shopOwnerId)
            if (recipientSocketId) {
                io.to(recipientSocketId).emit('receive_inquiry', data)
            }
        })

        socket.on('disconnect', async () => {
            // Handle user disconnect
            console.log('userDisconnect')
            onlineUsers.forEach((value, key) => {
                if (value === socket.id) {
                    UserModel.findOneAndUpdate({ _id: key }, { lastOnline: new Date() })
                    onlineUsers.delete(key)
                    // Emit event to notify frontend about user's disconnection
                    io.emit('user-disconnected', key)
                }
            })
        })

        socket.on('sendMessage', (data) => {
            // Emit the message to the recipient's socket
            const sendUserSocket = onlineUsers.get(data.receiver)
            if (sendUserSocket) {
                io.to(sendUserSocket).emit('receiveMessage', data)
            }
        })
        socket.on('typing', (data) => {
            const recipientSocketId = onlineUsers.get(data.receiver)
            if (recipientSocketId) {
                io.to(recipientSocketId).emit('typingResponse', data)
            }
        })
    })
}
