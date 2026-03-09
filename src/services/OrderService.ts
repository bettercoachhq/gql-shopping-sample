import { Service } from 'typedi'
import type { CreateInquiryPayload } from '../domain/order/dto'
import type { Inquiry } from '../domain/order/inquiry'
import type { OrderRepository } from '../repositories/OrderRepository'

@Service()
export class OrderService {
    constructor(private orderRepository: OrderRepository) {}

    async createInquiry(payload: CreateInquiryPayload, userId: string) {
        return await this.orderRepository.createInquiry(payload, userId)
    }

    async getInquiries(status: string, userId: string, shopId?: string, cursor?: string) {
        return await this.orderRepository.getInquiries(status, userId, shopId, cursor)
    }

    getInquiryById(inquiryId: string): Promise<Inquiry> {
        return this.orderRepository.getInquiryById(inquiryId)
    }

    async updateInquiryStatus(inquiryId: string) {
        return await this.orderRepository.updateInquiryStatus(inquiryId)
    }

    // Other service methods...
}
