import { Field, ObjectType, registerEnumType } from 'type-graphql'
import { PaymentStatus } from '../../types/enums'
import { Product } from '../product/Product'
import { Shop } from '../users/Shop'
import { PageInfo, User } from '../users/User'

registerEnumType(PaymentStatus, {
    name: 'InquiryPaymentStatus', // Mandatory
    description: 'Payment status for the inquiry' // Optional
})

@ObjectType()
export class Inquiry {
    @Field(() => String)
    id: string

    @Field(() => User)
    customer: User

    @Field(() => Product, { nullable: true })
    product?: Product | null

    @Field(() => Shop)
    shop: Shop

    @Field(() => Boolean)
    fulfiled: Shop

    @Field(() => Boolean, { defaultValue: false })
    isCustomerMarkedAsfulfiled: boolean

    @Field(() => String, { defaultValue: 'New' })
    status: string

    @Field(() => Boolean, { defaultValue: false })
    isShopMarkedAsfulfiled: boolean

    @Field(() => PaymentStatus, {
        defaultValue: PaymentStatus.PayoutPending
    })
    paymentStatus: string

    @Field(() => String, { nullable: true })
    notes: string

    @Field(() => String, { defaultValue: 1 })
    quantity: string

    @Field(() => String, { nullable: true })
    phoneNumber: string

    @Field(() => Date, { nullable: true })
    createdAt: Date

    @Field(() => Date, { nullable: true })
    updatedAt: Date
}

@ObjectType()
export class InquiryListResponse {
    @Field(() => [Inquiry], { defaultValue: [], nullable: true })
    inquiryList?: Inquiry[] | null

    @Field(() => PageInfo)
    pageInfo: PageInfo
}
