import { Field, InputType } from 'type-graphql'

@InputType()
export class CreateMessagePayload {
    @Field(() => String)
    message: string

    @Field(() => String)
    sender: string

    @Field(() => [String])
    users: string[]

    @Field(() => String, { nullable: true })
    product: string
}

@InputType()
export class GetMessagePayload {
    @Field(() => String)
    to: string

    @Field(() => String)
    from: string
}
