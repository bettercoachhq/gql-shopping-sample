import { getModelForClass, prop } from '@typegoose/typegoose'

export class Theme {
    @prop({ required: true })
    name!: string

    @prop({ required: true })
    url!: string
}

const ThemeModel = getModelForClass(Theme)

export default ThemeModel
