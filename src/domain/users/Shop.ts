import { Field, Int, ObjectType, registerEnumType } from 'type-graphql'
import { ShopOnboardingStatus } from '../../types/enums'
import { Place } from '../location/Place'
import { User } from './User'

registerEnumType(ShopOnboardingStatus, {
    name: 'ShopOnboardingStatus', // Mandatory
    description: 'The onboarding status of the shop.Ie the step he/she is after creating the shop' // Optional
})

@ObjectType()
export class BasicInfo {
    @Field(() => String, { nullable: true })
    shopName: string

    @Field(() => String, { nullable: true })
    shopBanner: string

    @Field(() => String, { nullable: true })
    shopBannerpublicId: string

    @Field(() => String, { nullable: true })
    shopDescription: string

    @Field(() => Place, { nullable: true })
    place: Place

    @Field(() => String, { nullable: true })
    placeExtra?: string

    @Field(() => String, { nullable: true })
    placeName: string

    @Field(() => String, { nullable: true })
    countyName: string

    @Field(() => String, { nullable: true })
    county: string
}

@ObjectType()
export class Social {
    @Field(() => String, { nullable: false, defaultValue: '+254' })
    code: string

    @Field(() => String)
    phoneNumber: string

    @Field(() => Boolean, { defaultValue: false })
    isWhatsapp: boolean

    @Field(() => String, { nullable: true })
    facebookLink?: string

    @Field(() => String, { nullable: true })
    instagramLink?: string

    @Field(() => String, { nullable: true })
    tiktokLink?: string
}

@ObjectType({ description: 'The shop model' })
export class Shop {
    @Field(() => String, { nullable: true })
    id: string

    @Field(() => String, { nullable: true })
    _id: string

    @Field(() => String, { description: 'The user of the shop' })
    owner: string

    @Field(() => String, { description: 'The user of the shop id' })
    userId: string

    @Field(() => Date, { nullable: true })
    lastOnline?: Date | null

    @Field(() => BasicInfo, { nullable: true })
    basicInfo?: BasicInfo | null

    @Field(() => String, { nullable: true })
    reason?: string

    @Field(() => Int, { nullable: true, defaultValue: 0 })
    followersCount?: number | null

    @Field(() => Int, { nullable: true, defaultValue: 0 })
    inquiriesCount?: number | null

    @Field(() => String, { nullable: true })
    slug?: string

    @Field(() => String, { nullable: true })
    theme?: string

    @Field(() => Number, { defaultValue: 0 })
    views: number

    @Field(() => Social, { nullable: true })
    socials?: Social

    @Field(() => Boolean, { defaultValue: false })
    reviewed?: boolean

    @Field(() => Boolean, { defaultValue: false })
    featured?: boolean | null

    @Field(() => Boolean, { defaultValue: false })
    verified?: boolean

    @Field(() => Boolean, { defaultValue: false })
    live: boolean

    @Field(() => Date)
    createdAt: Date

    @Field(() => ShopOnboardingStatus, {
        defaultValue: ShopOnboardingStatus.WaitingShopReason
    })
    onboardingStatus: string
}

@ObjectType()
export class ShopResponse {
    @Field(() => [Shop], { defaultValue: [] })
    shopList: Shop[]
}

@ObjectType()
export class FollowersPageInfo {
    @Field(() => String, { nullable: true })
    endCursor?: string

    @Field(() => Boolean)
    hasNextPage: boolean

    @Field(() => Int)
    totalCount: number
}

@ObjectType()
export class ShopsPageInfo {
    @Field(() => String, { nullable: true })
    endCursor?: string

    @Field(() => Boolean)
    hasNextPage: boolean

    @Field(() => Int)
    totalCount: number
}

@ObjectType()
export class ShopFollowersResponse {
    @Field(() => [User], { nullable: true, defaultValue: [] })
    followers: User[]

    @Field()
    pageInfo: FollowersPageInfo
}

@ObjectType()
export class ShopListResponse {
    @Field(() => [Shop], { defaultValue: [] })
    shopList: Shop[]

    @Field()
    pageInfo: ShopsPageInfo
}
