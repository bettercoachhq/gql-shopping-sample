import { type DocumentType, type Ref, getModelForClass, prop } from '@typegoose/typegoose'
import { Language, role } from '../types/enums'
import { Place } from './Place'

export class User {
    @prop({ type: String, required: false })
    public profileId?: string

    @prop({ type: () => String, required: false })
    public displayName?: string

    @prop({ required: true })
    public provider!: string

    @prop({ type: () => String, required: false })
    public email?: string

    @prop({ type: () => Boolean, required: false, default: false })
    public emailVerified?: boolean

    @prop({ type: () => String, required: false })
    password?: string

    @prop({ type: () => String, required: false })
    sex?: string

    @prop({
        type: () => String,
        required: false,
        default: Language.ENGLISH,
        set: (language: string) => language.toUpperCase()
    })
    language?: string

    @prop({ type: () => Boolean, required: false, default: true })
    notifacations?: boolean

    @prop({ type: () => String, required: false })
    tileDisplay?: string

    @prop({ type: Date, required: false })
    lastOnline?: Date

    @prop({ type: () => String, required: false })
    public image?: string

    @prop({ ref: () => Place, required: false })
    public place?: Ref<Place>

    @prop({ type: () => String, required: false, enum: role, default: [role.USER] })
    roles!: role[]

    @prop({ type: () => Number, required: false })
    public otp?: number

    @prop({ type: Date, required: false })
    public otpExpiresAt?: Date

    @prop({ type: Date, required: false })
    public lastOtpSentAt?: Date
}

export class Admin {
    @prop({ type: () => String, required: false })
    public displayName?: string

    @prop({ type: () => String, required: false })
    public email?: string

    @prop({ required: true })
    password: string

    @prop({ type: () => String, enum: role, default: [role.ADMIN] })
    roles!: role[]
}

const UserModel = getModelForClass(User)
export const AdminModel = getModelForClass(Admin)

export type UserDocument = DocumentType<User>

export default UserModel
