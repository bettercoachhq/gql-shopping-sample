import { Arg, Authorized, Ctx, Mutation, Query, Resolver } from 'type-graphql'
import { CreateInquiryPayload } from '../domain/order/dto'
import { Inquiry, InquiryListResponse } from '../domain/order/inquiry'
import { InquiryModel } from '../entities/Order'
import { OrderService } from '../services/OrderService'
import type ShopiContext from '../types/context'
import { decodeAccessToken } from '../utils/Auth'
import { Container } from '../utils/DIContainer'
import { handleErrorResponse } from '../utils/graphql'

@Resolver(Inquiry)
export class OrderResolver {
    private orderService = Container.get(OrderService)

    @Authorized('USER')
    @Mutation(() => Inquiry)
    async createInquiry(
        @Arg('payload', () => CreateInquiryPayload) payload: CreateInquiryPayload,
        @Ctx() { authorization }: ShopiContext
    ): Promise<Inquiry> {
        let user: any
        if (authorization) {
            user = decodeAccessToken(authorization as string)
        }

        const existingInquiry = await InquiryModel.findOne({
            customer: user?.id,
            product: payload.product
        })
        if (existingInquiry) {
            throw handleErrorResponse(409, 'You have already inquired this product.')
        }

        return this.orderService.createInquiry(payload, user?.id ?? '')
    }

    @Query(() => InquiryListResponse, { nullable: true })
    async getInquiries(
        @Ctx() { authorization }: ShopiContext,
        @Arg('status') status: string,
        @Arg('shopId', { nullable: true }) shopId: string,
        @Arg('cursor', { nullable: true }) cursor: string
    ): Promise<InquiryListResponse | null> {
        let user: any
        if (authorization) {
            user = decodeAccessToken(authorization as string)
        }

        if (!shopId) {
            throw handleErrorResponse(409, 'No shop found')
        }

        return this.orderService.getInquiries(status, user?.id ?? '', shopId, cursor)
    }

    @Query(() => Inquiry)
    getInquiryById(@Arg('inquiryId') inquiryId: string): Promise<Inquiry> {
        return this.orderService.getInquiryById(inquiryId)
    }

    @Mutation(() => Inquiry)
    async updateInquiryStatus(@Arg('inquiryId') inquiryId: string): Promise<Inquiry> {
        return this.orderService.updateInquiryStatus(inquiryId)
    }

    // Other resolver methods...
    // updateShopShipping -> product level
}
