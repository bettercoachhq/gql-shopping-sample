import { Service } from 'typedi'
import type { CreateMessagePayload, GetMessagePayload } from '../domain/messages/dto'
import type { HelpContact, Message, MessagesListResponse } from '../domain/messages/message'
import type { UsersListResponse } from '../domain/users/User'
import type { MessagesRepository } from '../repositories/MessagesRepository'

@Service()
export class MessageService {
    constructor(private messagesRepository: MessagesRepository) {}

    async sendMessage(payload: CreateMessagePayload): Promise<Message | null> {
        return await this.messagesRepository.sendMessage(payload)
    }

    async getUserMessages(payload: GetMessagePayload): Promise<MessagesListResponse> {
        return await this.messagesRepository.getUserMessages(payload)
    }

    async getUserChatList(userId: string): Promise<UsersListResponse> {
        return await this.messagesRepository.getUserChatList(userId)
    }

    async addHelpContact(contact: string): Promise<HelpContact> {
        return await this.messagesRepository.addHelpContact(contact)
    }

    async markAsRead(from: string, to: string): Promise<string> {
        return await this.messagesRepository.markAsRead(from, to)
    }
}
