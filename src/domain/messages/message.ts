import { Field, ObjectType } from 'type-graphql'
import { Product } from '../product/Product'
import { PageInfo, User } from '../users/User'

@ObjectType()
export class Message {
    @Field(() => String)
    id: string

    @Field(() => String)
    message: string

    @Field(() => User, { nullable: true })
    sender: User

    @Field(() => [User], { nullable: true })
    users: User[]

    @Field(() => Product, { nullable: true })
    product: Product

    @Field(() => Boolean, { defaultValue: false })
    read?: boolean

    @Field(() => Date)
    createdAt: Date

    @Field(() => Date)
    updatedAt: Date
}

@ObjectType()
export class MessagesListResponse {
    @Field(() => [Message], { defaultValue: [] })
    messageList: Message[]

    @Field(() => PageInfo, { nullable: true })
    pageInfo: PageInfo
}

@ObjectType()
export class HelpContact {
    @Field(() => String)
    id: string

    @Field(() => String)
    contact: string

    @Field(() => Boolean, { nullable: true, defaultValue: false })
    resolved: boolean
}
