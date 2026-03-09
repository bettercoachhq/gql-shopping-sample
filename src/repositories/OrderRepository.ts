import { Types } from 'mongoose'
import { Service } from 'typedi'
import type { CreateInquiryPayload } from '../domain/order/dto'
import type { Inquiry, InquiryListResponse } from '../domain/order/inquiry'
import type { PageInfo } from '../domain/users/User'
import { InquiryModel } from '../entities/Order'
import { handleErrorResponse } from '../utils/graphql'

@Service()
export class OrderRepository {
    async createInquiry(payload: CreateInquiryPayload, userId: string): Promise<Inquiry> {
        console.log(payload)
        try {
            const inquiryData = (await InquiryModel.create({
                customer: userId,
                product: payload.product,
                shop: payload.shop,
                notes: payload?.notes,
                phoneNumber: payload.phoneNumber,
                quantity: payload.quantity
            })) as unknown as Inquiry

            return inquiryData
        } catch (_error) {
            throw handleErrorResponse(500, 'Failed to create inquiry')
        }
    }

    async getInquiries(
        status: string,
        _userId: string,
        shopId?: string,
        cursor?: string
    ): Promise<InquiryListResponse> {
        try {
            const pageSize = 10 // Set your desired page size
            const query: any = {}

            if (cursor) {
                query._id = { $lt: new Types.ObjectId(cursor) }
            }
            if (shopId) {
                query.shop = shopId
            }

            const inquiries = await InquiryModel.find({
                // customer: userId,
                ...query,
                status
            })
                .sort({ seen: 1, createdAt: -1 })
                .limit(pageSize + 1)
                .populate({
                    path: 'product',
                    populate: {
                        path: 'shop' // Populating the 'shop' field under the 'product'
                    }
                })
                .populate('customer') // Populating the 'user' field
                .exec()
            const hasNextPage = inquiries?.length > pageSize
            const edges = hasNextPage ? inquiries?.slice(0, -1) : inquiries

            const endCursor = hasNextPage ? edges[edges.length - 1]._id.toHexString() : null

            const totalCount = await InquiryModel.countDocuments({
                shop: shopId,
                status: 'NEW'
            })

            const pageInfo: PageInfo = {
                endCursor: endCursor || null || undefined,
                hasNextPage,
                totalCount
            }

            console.log(edges)

            return {
                // inquiryList: edges.map((node: any) => node),
                inquiryList: edges.filter((edge) => edge.product !== null).map((node: any) => node),
                pageInfo
            }
        } catch (error) {
            console.error(error)
            throw new Error('failed to Inquiries')
        }
    }

    async getInquiryById(inquiryId: string): Promise<Inquiry> {
        try {
            const pathsToPopulate = ['product', 'customer']

            const inquiryData = (
                await InquiryModel.findOne({
                    _id: inquiryId
                })
            )?.populate(pathsToPopulate) as unknown as Inquiry

            return inquiryData
        } catch (_error) {
            throw handleErrorResponse(500, 'Failed to fetch inquiry')
        }
    }

    async updateInquiryStatus(inquiryId: string): Promise<Inquiry> {
        try {
            // Find the inquiry by its ID and update its status
            const updatedInquiry = await InquiryModel.findOneAndUpdate(
                { _id: inquiryId },
                { status: 'VIEWED' }, // Set the status to 'Read' (you can adjust this as needed)
                { new: true } // Return the updated document
            )

            if (!updatedInquiry) {
                throw handleErrorResponse(404, 'Inquiry not found')
            }

            return updatedInquiry as unknown as Inquiry
        } catch (_error) {
            // Handle any errors that occur during the update process
            throw handleErrorResponse(500, 'Failed to update inquiry status')
        }
    }
}
