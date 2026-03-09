import { type Ref, getModelForClass, prop } from '@typegoose/typegoose'
import { Product } from './Product'
import { User } from './User'

export class Message {
    @prop({ required: true, type: String })
    message!: string

    @prop({ ref: User })
    users!: Ref<User>[]

    @prop({ ref: User })
    sender!: Ref<User>

    @prop({ default: Date.now })
    createdAt!: Date

    @prop({ type: Boolean, default: false, required: false })
    read?: boolean

    @prop({ ref: Product, required: false })
    product: Ref<User>

    @prop({ ref: 'Message', required: false }) // Reference to another Message for reply
    reply?: Ref<Message> // Reference to another Message object

    @prop({ default: Date.now })
    updatedAt!: Date
}

export class HelpContact {
    @prop({ required: true, type: String })
    contact!: string

    @prop({ required: false, type: Boolean, default: false })
    resolved: boolean
}

const MessageModel = getModelForClass(Message)
export const HelpContactModel = getModelForClass(HelpContact)

export default MessageModel
