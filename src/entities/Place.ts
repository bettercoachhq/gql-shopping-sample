import { ModelOptions, type Ref, getModelForClass, index, prop } from '@typegoose/typegoose'

// Define the County schema
class County {
    @prop({ required: true })
    public name!: string

    @prop({ required: true })
    public number!: number
}

// Define the Point schema for geo data
@ModelOptions({ schemaOptions: { _id: false } }) // with the schema option
class PointSchema {
    @prop({ required: true })
    public type!: string

    @prop({ required: true, type: [Number] })
    public coordinates!: number[]
}

@index({ geoLocation: '2dsphere' }) // Add 2dsphere index
class Place {
    @prop()
    public name?: string

    @prop({ default: false })
    public popular?: boolean

    @prop({ ref: () => County }) // reference to the County collection
    public county?: Ref<County>

    @prop()
    public geoLocation?: PointSchema
}

const CountyModel = getModelForClass(County)
const PlaceModel = getModelForClass(Place)

export { County, CountyModel, Place, PlaceModel }
