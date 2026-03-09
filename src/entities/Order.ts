import { type Ref, getModelForClass, prop } from '@typegoose/typegoose'
import { InquiryStatus, PaymentStatus } from '../types/enums'
import { Product } from './Product'
import { Shop } from './Shop'
import { User } from './User'

export class Inquiry {
    @prop({ ref: () => Product })
    public product: Ref<Product>

    @prop({ ref: () => User })
    public customer: Ref<User>

    @prop({ ref: () => Shop })
    public shop: Ref<Shop>

    @prop({ type: String, required: true })
    public phoneNumber: string

    @prop({
        enum: InquiryStatus,
        default: InquiryStatus.NEW,
        required: true
    })
    status: InquiryStatus

    @prop({ type: Boolean, default: false })
    public fulfiled: boolean

    @prop({ type: Boolean, default: false })
    public isCustomerMarkedAsfulfiled: boolean

    @prop({ type: Boolean, default: false })
    public isShopMarkedAsfulfiled: boolean

    @prop({ type: String, required: false })
    public notes: string

    @prop({ type: String, default: '' })
    public quantity: string

    @prop({
        enum: PaymentStatus,
        default: PaymentStatus.PayoutPending,
        required: true
    })
    paymentStatus: string

    @prop({ type: Number, default: 0, required: false })
    public amount?: number

    @prop({ default: Date.now })
    public createdAt: Date

    @prop({ default: Date.now })
    public updatedAt: Date
}

const InquiryModel = getModelForClass(Inquiry)

export { InquiryModel }
