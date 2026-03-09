import { Field, Int, ObjectType } from 'type-graphql'
import { Shop } from '../users/Shop'
import { User } from '../users/User'
import { Product } from './../product/Product'

@ObjectType()
class MediaPost {
    @Field(() => String, { nullable: true })
    secure_url?: string

    @Field(() => String, { nullable: true })
    public_id?: string
}

@ObjectType()
export class Comment {
    @Field(() => String)
    id: string

    @Field(() => User)
    user: User

    @Field(() => String)
    text: string

    @Field(() => Date, { nullable: true })
    public createdAt: Date

    @Field(() => Date, { nullable: true })
    public updatedAt: Date
}

@ObjectType()
export class Post {
    @Field(() => String)
    id: string

    @Field(() => String, { nullable: true })
    description?: string

    @Field(() => MediaPost)
    media?: MediaPost

    @Field(() => Boolean, { defaultValue: false, nullable: true })
    approved?: boolean

    @Field(() => [Product])
    products: Product[]

    @Field(() => Boolean, { defaultValue: true })
    isImages: boolean

    @Field(() => Boolean, { defaultValue: false })
    isGlobal: boolean

    @Field(() => [String], { nullable: true })
    tags: string[] | null

    @Field(() => Shop, { nullable: true })
    shop?: Shop

    @Field(() => [User], { defaultValue: [] })
    likes?: User[]

    @Field(() => [Comment], { nullable: true, defaultValue: [] })
    comments?: Comment[]

    @Field(() => Date, { nullable: true })
    public createdAt: Date

    @Field(() => Date, { nullable: true })
    public updatedAt: Date
}

@ObjectType()
export class PostPageInfo {
    @Field(() => String, { nullable: true })
    endCursor?: string | null

    @Field(() => Boolean)
    hasNextPage: boolean

    @Field(() => Int)
    totalCount: number
}

@ObjectType()
export class PostListResponse {
    @Field(() => [Post], { defaultValue: [] })
    post: Post[]

    @Field()
    pageInfo: PostPageInfo
}
