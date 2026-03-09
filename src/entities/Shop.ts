import { ModelOptions, type Ref, getModelForClass, index, prop } from '@typegoose/typegoose'
import { ShopOnboardingStatus } from '../types/enums'
import { Place } from './Place'
import { User } from './User'

@ModelOptions({ schemaOptions: { _id: false } }) // with the schema option
class Social {
    @prop({ type: String, required: true, default: '+254' })
    public code: string

    @prop({ type: String, required: true })
    public phoneNumber: string

    @prop({ type: Boolean, required: true, default: false })
    public isWhatsapp: boolean

    @prop({ type: String, required: false })
    public facebookLink?: string

    @prop({ type: String, required: false })
    public instagramLink?: string

    @prop({ type: String, required: false })
    public tiktokLink?: string
}

@ModelOptions({ schemaOptions: { _id: false } }) // with the schema option
class BasicInfo {
    @prop({ required: true, lowercase: true })
    public shopName!: string

    @prop({ type: String, required: false })
    public shopBanner?: string

    @prop({ type: String, required: false })
    public shopBannerpublicId?: string

    @prop({ type: String, required: true })
    public shopDescription!: string

    @prop({ ref: () => Place })
    public place: Ref<Place>

    @prop({ type: String, required: false })
    public placeExtra?: string
}

export class ShopView {
    @prop({ type: Number, default: 0 })
    public viewsCount: number

    @prop({ type: String, required: false })
    public sessionId?: string

    @prop({ default: Date.now })
    public createdAt: Date

    @prop({ default: Date.now })
    public updatedAt: Date
}

@index({
    slug: 1,
    'basicInfo.place.name': 1,
    'basicInfo.shopName': 1,
    'basicInfo.shopDescription': 1
})
export class Shop {
    @prop({ ref: () => User })
    public owner!: Ref<User>

    @prop({ _id: false, required: false })
    public basicInfo?: BasicInfo

    @prop({ lowercase: true })
    public slug?: string

    @prop({ type: String, required: false })
    public reason?: string

    @prop({ required: false })
    public theme?: string

    @prop({ type: Social, required: false })
    public socials?: Social

    @prop({ default: true })
    public reviewed: boolean

    @prop({ default: false })
    public verified: boolean

    @prop({ default: false })
    public featured: boolean

    @prop({ type: Number, default: 0 })
    views: number

    @prop({ default: false })
    public live: boolean

    @prop({ type: Boolean, default: false })
    public boost: boolean

    @prop({ default: Date.now })
    public createdAt: Date

    @prop({ default: Date.now })
    public updatedAt: Date

    @prop({
        default: ShopOnboardingStatus.WaitingShopReason,
        required: true
    })
    onboardingStatus: string
}

// Follower Model

export class Follower {
    @prop({ ref: () => Shop })
    public shop: Ref<Shop>

    @prop({ ref: () => User })
    public user!: Ref<User>
}

export const ShopModel = getModelForClass(Shop)
export const FollowerModel = getModelForClass(Follower)
