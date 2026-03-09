import { Field, ID, InputType, Int, InterfaceType, ObjectType, registerEnumType } from 'type-graphql'
import { Language, role } from '../../types/enums'
import { Place } from '../location/Place'
import { Shop } from './Shop'

registerEnumType(role, {
    name: 'Role', // Mandatory
    description: 'The user access roles' // Optional
})

@ObjectType()
export class LastMessage {
    @Field(() => String, { nullable: true })
    content: string

    @Field(() => Boolean, { defaultValue: false })
    owner?: boolean

    @Field(() => Boolean, { defaultValue: false })
    read?: boolean

    @Field(() => Date, { nullable: true })
    createdAt: Date
}

@ObjectType()
export class User {
    @Field(() => ID, { nullable: true })
    id: string

    @Field(() => ID, { nullable: true })
    _id?: string | null

    @Field(() => String, { nullable: true })
    displayName?: string

    @Field(() => Boolean, { defaultValue: true, nullable: true })
    notifacations?: boolean

    @Field(() => String, { nullable: true })
    email?: string

    @Field(() => Boolean, { nullable: true })
    emailVerified?: boolean | null

    @Field(() => String, { defaultValue: Language.ENGLISH, nullable: true })
    language?: string

    @Field(() => String, { nullable: true })
    profileId?: string

    @Field(() => String, { nullable: true })
    provider?: string | null

    @Field(() => String, { nullable: true })
    image?: string | null

    @Field(() => String, { nullable: true })
    sex?: string | null

    @Field(() => String, { nullable: true, defaultValue: 'vertical' })
    tileDisplay?: string | null

    @Field(() => Place, { nullable: true })
    place?: Place

    @Field(() => LastMessage, { nullable: true })
    lastMessage?: LastMessage

    @Field(() => Date, { nullable: true })
    lastOnline?: Date | null

    @Field(() => [role], { nullable: true })
    roles: role[]

    @Field({ nullable: true })
    password?: string

    @Field(() => Shop, { nullable: true })
    shop?: Shop

    @Field(() => Number, { defaultValue: 0, nullable: true })
    unreadCount?: number

    @Field(() => String, { nullable: true })
    otp?: string | null

    @Field(() => Date, { nullable: true })
    otpExpiresAt?: Date | null

    @Field(() => Date, { nullable: true })
    lastOtpSentAt?: Date | null
}

@InputType()
export class CreateUserPayload {
    @Field(() => String, { nullable: true })
    displayName?: string | null

    @Field(() => String, { nullable: true })
    email?: string

    @Field(() => Boolean, { nullable: true })
    emailVerified?: boolean | null

    @Field(() => String, { nullable: true })
    profileId?: string | null

    @Field(() => String)
    provider: string

    @Field(() => String, { nullable: true })
    image?: string | null

    @Field(() => String, { nullable: true })
    password?: string | null

    @Field(() => [role], { nullable: true })
    roles?: role[] | null

    @Field(() => Boolean, { nullable: true, defaultValue: false })
    isShop?: boolean | null
}

@InterfaceType()
abstract class ISuccessAuthResponse {
    @Field()
    accessToken: string

    @Field()
    authToken: string

    @Field()
    user: User
}

@ObjectType({ implements: ISuccessAuthResponse, simpleResolvers: true })
export class SuccessAuthResponse implements ISuccessAuthResponse {
    accessToken: string
    authToken: string
    user: User

    constructor(payload: ISuccessAuthResponse) {
        this.accessToken = payload.accessToken
        this.authToken = payload.authToken
        this.user = payload.user
    }
}

@ObjectType()
export class PageInfo {
    @Field(() => String, { nullable: true })
    endCursor?: string

    @Field(() => Boolean)
    hasNextPage: boolean

    @Field(() => Int)
    totalCount: number
}

@ObjectType()
export class UsersListResponse {
    @Field(() => [User], { defaultValue: [] })
    usersList: User[]

    @Field()
    pageInfo: PageInfo
}

@ObjectType()
export class UserOTP {
    @Field(() => String, { nullable: true })
    otp?: string | null

    @Field(() => Date, { nullable: true })
    otpExpiresAt?: Date | null
}
