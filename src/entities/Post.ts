import { type Ref, getModelForClass, prop } from '@typegoose/typegoose'
import { Media, Product } from './Product'
import { Shop } from './Shop'
import { User } from './User'

class Post {
    @prop({ ref: () => Product, required: true })
    public products: Product[]

    @prop({ ref: () => Shop, required: true })
    public shop: Ref<Shop>

    @prop({ type: String, required: false })
    public description?: string

    @prop({ type: Media, required: true })
    public media: Media

    @prop({ default: false })
    public approved?: boolean

    @prop({ type: Boolean, required: false, default: true })
    public isImages?: boolean

    @prop({ type: Boolean, required: true, default: false })
    public isGlobal: boolean

    @prop({ type: [String], required: false }) // Change type to [String]
    public tags?: string[] // Change the type to string[]

    @prop({ ref: () => User, default: [], required: false })
    public likes?: User[]

    @prop({ default: Date.now })
    public createdAt: Date

    @prop({ default: Date.now })
    public updatedAt: Date
}

class Comment {
    @prop({ ref: () => User, required: true })
    public user: Ref<User>

    @prop({ type: String, required: true })
    public text: string

    @prop({ ref: () => Post, required: true })
    public post: Ref<Post>

    @prop({ default: Date.now })
    public createdAt: Date

    @prop({ default: Date.now })
    public updatedAt: Date
}

const PostModel = getModelForClass(Post)
const CommentModel = getModelForClass(Comment)

export { PostModel, CommentModel }
