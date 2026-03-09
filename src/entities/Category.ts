import { type Ref, getModelForClass, prop } from '@typegoose/typegoose'

//@modelOptions({ schemaOptions: { collection: 'parent_category' } })
class ParentCategory {
    @prop({ required: true })
    public name!: string

    @prop()
    public image?: string

    @prop({ unique: true })
    public slug?: string

    @prop({ type: Boolean, default: false })
    public live: boolean
}

class Category {
    @prop({ ref: () => ParentCategory, required: true })
    public parentCategory!: Ref<ParentCategory>

    @prop({ required: true })
    public name!: string

    @prop({ required: true })
    public image!: string

    @prop({ required: true, unique: true })
    public type!: string // This could be the subcategory type (e.g., "beauty", "automotive")

    @prop({ type: () => [Attribute], default: [] })
    public attributes?: Attribute[]

    @prop({ type: Boolean, default: true })
    public live?: boolean
}

class Attribute {
    @prop({ required: true })
    public name!: string

    @prop({ type: Boolean, default: true })
    public live?: boolean

    @prop()
    public valueType?: string

    @prop({ required: false })
    public options?: string[] | null
}

const ParentCategoryModel = getModelForClass(ParentCategory)
const CategoryModel = getModelForClass(Category)

export { ParentCategory, Category, ParentCategoryModel, CategoryModel }
