import { Field, InputType } from 'type-graphql'

@InputType()
class MediaPostInput {
    @Field(() => String, { nullable: true })
    secure_url?: string

    @Field(() => String, { nullable: true })
    public_id?: string

    @Field(() => String, { nullable: true })
    thumb_nail?: string
}

@InputType()
export class CreatePostPayload {
    @Field(() => String, { nullable: true })
    description?: string

    @Field(() => MediaPostInput, { nullable: true })
    media: MediaPostInput

    @Field(() => [String])
    products: string[]

    @Field(() => Boolean)
    isImages: boolean

    @Field(() => [String], { defaultValue: [], nullable: true })
    tags?: string[]
}
