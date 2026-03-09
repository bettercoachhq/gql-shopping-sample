import { Field, ObjectType } from 'type-graphql'
import { Shop } from './Shop'
import { User } from './User'

@ObjectType()
export class Follower {
    @Field(() => Shop)
    shop: Shop

    @Field(() => User)
    user: User
}
