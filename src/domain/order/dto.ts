import { Field, InputType } from 'type-graphql'

@InputType()
export class CreateInquiryPayload {
    @Field(() => String)
    product: string

    @Field(() => String, { nullable: true })
    shop?: string

    @Field(() => String, { nullable: true })
    notes?: string

    @Field(() => String, { nullable: true })
    quantity?: string

    @Field(() => String)
    phoneNumber: string
}
