import { Field, ObjectType } from 'type-graphql'
import { PageInfo } from './User'

@ObjectType()
export class Theme {
    @Field(() => String)
    id: string

    @Field(() => String, { nullable: true })
    name?: string

    @Field(() => String)
    url: string
}

@ObjectType()
export class ThemeListResponse {
    @Field(() => [Theme], { defaultValue: [] })
    themeList: Theme[]

    @Field(() => PageInfo)
    pageInfo: PageInfo
}
