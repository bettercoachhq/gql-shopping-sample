import { Field, InterfaceType, ObjectType } from 'type-graphql'
import type { User } from './User'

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
