import { getModelForClass, prop } from '@typegoose/typegoose'
import { Media, Product } from './Product'
import { User } from './User'

export class Review {
    @prop({ ref: () => Product })
    public product: Product

    @prop({ ref: () => User })
    public user: User

    @prop({ required: true })
    review!: string

    @prop({ required: false })
    rating?: number

    @prop({ required: false, default: true })
    isImages?: boolean

    @prop({ ref: () => User, default: [], required: false })
    public likes?: User[]

    @prop({ ref: () => User, default: [], required: false })
    public dislikes?: User[]

    @prop({ default: Date.now })
    public createdAt: Date

    @prop({ default: Date.now })
    public updatedAt: Date

    @prop({ type: [Media] })
    public media?: Media[]
}

export class ReviewProductImages {
    @prop({ ref: () => Product })
    public product: Product

    @prop({ type: [Media], default: [] })
    public images?: Media[]

    @prop({ ref: () => User })
    public user: User

    @prop({ default: Date.now })
    public createdAt: Date

    @prop({ default: Date.now })
    public updatedAt: Date
}

const ReviewModel = getModelForClass(Review)
export const ReviewProductImagesModel = getModelForClass(ReviewProductImages)

export default ReviewModel
