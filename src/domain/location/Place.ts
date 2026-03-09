import { Field, ObjectType } from 'type-graphql'

@ObjectType()
export class Point {
    @Field(() => String)
    type: string

    @Field(() => [Number], { nullable: true })
    coordinates: number[]
}

@ObjectType()
export class County {
    @Field()
    id: string

    @Field()
    name: string

    @Field({ nullable: true })
    number?: number

    @Field(() => [Place], { nullable: true })
    places?: Place[]
}

@ObjectType()
export class Place {
    @Field()
    id: string

    @Field({ nullable: true })
    name: string

    @Field(() => County, { nullable: true })
    county: County

    @Field(() => Boolean, { nullable: true })
    popular?: boolean

    @Field({ nullable: true })
    geoLocation: Point
}

@ObjectType()
export class LocationListResponse {
    @Field(() => [County], { defaultValue: [] })
    placeList: County[]
}
