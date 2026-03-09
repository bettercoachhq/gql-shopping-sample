import {
  ModelOptions,
  type Ref,
  getModelForClass,
  index,
  prop,
  // searchIndex,
} from '@typegoose/typegoose'
import { Shop } from './Shop'
import { User } from './User'

@ModelOptions({ schemaOptions: { _id: false } }) // with the schema option
export class Media {
  @prop()
  secure_url?: string

  @prop()
  public_id?: string

  @prop({ required: false })
  thumb_nail?: string

  @prop({ required: false, default: false })
  is_social?: boolean
}

export class ProductView {
  @prop({ ref: () => Product, required: true })
  public product!: Ref<Product>

  @prop({ default: Date.now })
  public viewedAt!: Date

  @prop({ type: String, required: false })
  public viewerId?: string
}
@index({
  title: 'text',
  description: 'text',
  category: 'text',
  'attributes.key': 'text',
  brand: 'text',
  price: 'text',
  '$**': 'text', // Wildcard for all fields
})
export class Product {
  @prop({ required: true })
  public category!: string

  @prop({ type: Number, default: 0, required: false })
  views?: number | null

  @prop({ required: true, default: 1 })
  public stockCount!: number

  @prop({ required: false })
  public quantityRemaining?: number

  @prop({ default: false })
  public approved?: boolean

  @prop({ default: true })
  public inStock?: boolean

  @prop({ default: true })
  public live: boolean

  @prop({ default: false })
  public featured?: boolean

  @prop({ required: true })
  public title!: string

  @prop({ required: false })
  public color?: string | null

  @prop({ ref: () => Shop, required: true })
  public shop!: Shop

  @prop({ type: [Media], default: [] })
  public images?: Media[]

  @prop({ type: Media })
  public video?: Media

  @prop({ type: String, required: false })
  public type?: string

  @prop({ type: String, required: false })
  brand?: string

  @prop({ required: true })
  description!: string

  @prop({ type: [Number], required: true })
  price!: number[]

  @prop({ default: false })
  negotiable?: boolean

  @prop({ type: String, required: false, default: 'Ksh' })
  currency?: string

  @prop({ type: String })
  slug?: string

  @prop({ default: Date.now })
  public createdAt: Date

  @prop({ default: Date.now })
  public updatedAt: Date

  @prop({ type: Object, _id: false, default: {} }) // Use an Object type to handle dynamic attributes
  attributes?: Record<string, string | string[]>
}
export class HomeAdProduct {
  @prop({ ref: () => Product })
  public product?: Product

  @prop({ type: Boolean, default: false })
  public isActive: boolean
}

export class FavouriteProducts {
  @prop({ ref: () => Product })
  public product!: Ref<Product>

  @prop({ ref: () => User })
  public user!: Ref<User>

  @prop({ default: Date.now })
  public createdAt: Date

  @prop({ default: Date.now })
  public updatedAt: Date
}
export class ProductFlag {
  @prop({ ref: () => Product, required: true })
  product!: Ref<Product>

  @prop({ ref: () => User, required: true })
  user!: Ref<User>

  @prop({
    required: true,
    enum: ['scam', 'inappropriate', 'misleading', 'spam', 'other'],
  })
  reason!: string

  @prop({ default: '', maxlength: 500 })
  message?: string

  @prop({ default: Date.now })
  flaggedAt!: Date
}

@ModelOptions({ schemaOptions: { _id: false } })
export class TrackingEvent {
  @prop({ required: true })
  trackingNumber!: string

  @prop({ required: true })
  eventType!: string // e.g., "dispatched", "arrived_in_town", "rider_signed", "delivered"

  @prop({ required: true })
  location!: string // Location where the event occurred, e.g., "Nairobi", "Nyahururu"

  @prop({ required: true })
  timestamp!: Date // Timestamp of the event (when it happened)

  @prop({ required: true })
  description!: string // A description of the event, e.g., "Item dispatched to rider", "Rider has arrived in town"

  @prop({ required: false })
  signedBy?: string // The person who signed for the delivery (e.g., rider's name or customer)

  @prop({ required: false })
  proofImageUrl?: string // Optional image of the signature

  @prop({ required: false })
  contactNumber?: string // Optional contact number of the rider (e.g., for dispatch or arrival updates)
}

export class LineItem {
  @prop({ ref: () => Product, required: true })
  product!: Ref<Product>

  @prop({ required: true })
  title!: string

  @prop({ required: true })
  price!: number

  @prop({ required: true })
  quantity!: number

  @prop({ ref: () => Shop, required: true })
  shopId!: Ref<Shop>

  @prop()
  thumbnail?: string

  @prop({ type: () => [TrackingEvent], default: [], required: false })
  trackingHistory?: TrackingEvent[] // Sfor indivudual track if eg dispacthed diffrently though its one order

  @prop({ default: 'Ksh' })
  currency?: string

  @prop({ type: Object, _id: false })
  attributes?: Record<string, string | string[]>
}

export class Cart {
  @prop({ ref: () => User, required: true, unique: true })
  user!: Ref<User> // One active cart per user

  @prop({ type: () => [LineItem], _id: false, default: [] })
  items!: LineItem[]

  @prop({ default: Date.now })
  updatedAt!: Date
}

export class Order {
  @prop({ required: true })
  orderNumber!: string

  @prop({ ref: () => User, required: true })
  user!: Ref<User>

  @prop({ type: () => [LineItem], _id: false })
  items!: LineItem[]

  @prop({ required: true })
  shippingAddress!: string

  @prop({ enum: ['pay_on_delivery', 'mpesa', 'card'], default: 'pay_on_delivery' })
  paymentMethod!: 'pay_on_delivery' | 'mpesa' | 'card'

  @prop({
    enum: ['pending', 'paid', 'in_transit', 'cancelled', 'delivered'],
    default: 'pending',
  })
  orderStatus!: 'pending' | 'paid' | 'in_transit' | 'cancelled' | 'delivered'

  @prop({ default: 0 })
  totalAmount!: number

  @prop({ default: 0 })
  shippingFee!: number

  @prop({ default: 0 })
  shippingDiscount!: number

  @prop({ default: 2 })
  dispatchTimeInDays!: number

  @prop({ required: false })
  deliveryNotes?: string

  @prop({ required: false })
  contactPhoneNumber?: string

  @prop({ required: true })
  recipientPhoneNumber!: string

  @prop({ required: false })
  recipientEmail?: string

  @prop({ required: true })
  recipientFullNamer!: string

  @prop({ required: false })
  shippingAddressName?: string

  @prop({ type: () => [TrackingEvent], default: [], required: false })
  trackingHistory?: TrackingEvent[] // Store multiple tracking e

  @prop({ default: Date.now })
  createdAt!: Date
}

const CartModel = getModelForClass(Cart)
const OrderModel = getModelForClass(Order)

const ProductModel = getModelForClass(Product)
const HomeAdProductModel = getModelForClass(HomeAdProduct)
const FavouriteProductModel = getModelForClass(FavouriteProducts)
const ProductViewModel = getModelForClass(ProductView)
const ProductFlagModel = getModelForClass(ProductFlag)

export {
  ProductModel,
  HomeAdProductModel,
  FavouriteProductModel,
  ProductViewModel,
  ProductFlagModel,
  CartModel,
  OrderModel,
}
