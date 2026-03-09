import { Field, ID, InputType } from 'type-graphql'
import { Language, role } from '../../types/enums'

@InputType({
    description:
        'This the shop basic info payload:Including the place and place extra.Place extra is if the user not find his exact location'
})
export class ShopBasicInfoPayload {
    @Field()
    shopName: string

    @Field(() => String, { nullable: true })
    shopBanner: string

    @Field(() => String, { nullable: true })
    shopBannerpublicId: string

    @Field(() => String, { nullable: true })
    shopDescription: string

    @Field()
    place: string

    @Field(() => String, { nullable: true })
    placeExtra?: string
}

@InputType({ description: 'Phone number and code' })
export class ShopContactsInfoPayload {
    @Field(() => String, { nullable: true })
    code: string

    @Field(() => String)
    phoneNumber: string

    @Field(() => Boolean)
    isWhatsapp: boolean

    @Field(() => String, { nullable: true })
    facebookLink?: string

    @Field(() => String, { nullable: true })
    instagramLink?: string

    @Field(() => String, { nullable: true })
    tiktokLink?: string
}

@InputType()
export class CreateAdminPayload {
    @Field(() => String, { nullable: true })
    displayName?: string

    @Field(() => String, { nullable: true })
    email?: string

    @Field(() => String, { nullable: true })
    password: string

    @Field(() => [role], { nullable: true })
    roles: role[]
}

@InputType()
export class ShopFilters {
    @Field(() => String, { nullable: true })
    status?: string | null

    @Field(() => String, { nullable: true })
    endCursor?: string | null

    @Field(() => String, { nullable: true })
    query?: string | null
}

@InputType()
export class UserUpdatePayload {
    @Field(() => ID)
    id: string

    @Field(() => String, { nullable: true })
    displayName?: string | null

    @Field(() => String, { nullable: true })
    image?: string | null

    @Field(() => String, { nullable: true })
    sex?: string | null

    @Field(() => String, { nullable: true })
    tileDisplay?: string | null

    @Field(() => String, { nullable: true })
    place?: string | null

    @Field(() => String, { defaultValue: Language.ENGLISH, nullable: true })
    language?: string

    @Field(() => Boolean, { defaultValue: true, nullable: true })
    notifacations?: boolean | null
}
