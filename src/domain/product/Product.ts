import { GraphQLJSONObject } from 'graphql-scalars'
import { Field, Float, ID, Int, ObjectType } from 'type-graphql'
import type { ShopOnboardingStatus } from '../../types/enums'
import { Shop } from '../users/Shop'
import { PageInfo, User } from '../users/User'

@ObjectType()
export class ParentCategory {
  @Field(() => ID, { nullable: true })
  id?: string

  @Field(() => String, { nullable: true })
  name?: string

  @Field(() => String, { nullable: true, defaultValue: [] })
  image?: string

  @Field(() => String, { nullable: true })
  slug?: string

  @Field(() => Boolean, { defaultValue: false })
  live: boolean
}

@ObjectType()
export class Category {
  @Field(() => ID, { nullable: true })
  id?: string

  @Field(() => String, { nullable: true })
  image?: string

  @Field(() => String, { nullable: true })
  name?: string

  @Field(() => String, { nullable: true })
  type?: string

  @Field(() => ParentCategory, { nullable: true })
  parentCategoryDetails?: ParentCategory | null

  @Field(() => [Attribute], { nullable: true, defaultValue: [] })
  attributes?: Attribute[]

  @Field(() => Boolean, { defaultValue: true, nullable: true })
  live?: boolean | null

  @Field(() => [Category], { nullable: true })
  categories?: Category[] | null
}

@ObjectType()
export class Attribute {
  @Field(() => String, { nullable: true })
  name?: string

  @Field(() => String)
  valueType: string

  @Field(() => [String], { nullable: true })
  options?: string[] | null
}

@ObjectType()
export class Media {
  @Field(() => String, { nullable: true })
  secure_url?: string

  @Field(() => String, { nullable: true })
  public_id?: string
}

@ObjectType()
export class Product {
  @Field(() => ID, { nullable: true })
  id: string

  @Field(() => Number, { defaultValue: 0, nullable: true })
  views?: number | null

  @Field(() => String, { nullable: true })
  category?: string

  @Field(() => Shop, { nullable: true })
  shop: Shop

  @Field(() => String, { defaultValue: 'Ksh', nullable: true })
  currency?: string

  @Field(() => Boolean, { defaultValue: false, nullable: true })
  approved?: boolean

  @Field(() => String, { nullable: true })
  title?: string

  @Field(() => Number, { nullable: true })
  stockCount?: number | null

  @Field(() => Number, { nullable: true })
  quantityRemaining?: number | null

  @Field(() => Boolean, { defaultValue: true, nullable: true })
  inStock?: string

  @Field(() => Boolean, { defaultValue: true, nullable: true })
  live?: string

  @Field(() => Boolean, { defaultValue: false, nullable: true })
  featured?: boolean

  @Field(() => Boolean, { defaultValue: false, nullable: true })
  showStock?: boolean

  @Field(() => [Media], { defaultValue: [] })
  images: Media[]

  @Field(() => Media, { nullable: true })
  video: Media

  @Field(() => String, { nullable: true })
  type: string

  @Field(() => String, { nullable: true })
  brand?: string

  @Field(() => String, { nullable: true })
  color?: string | null

  @Field(() => String, { nullable: true })
  description: string

  @Field(() => [Number])
  price: number[]

  @Field(() => Boolean, { defaultValue: false, nullable: true })
  negotiable?: boolean

  @Field(() => String, { nullable: true })
  slug?: string

  @Field(() => Boolean, { nullable: true, defaultValue: false })
  isAddedToFavs?: boolean

  @Field(() => Number, { nullable: true, defaultValue: 0 })
  averageRating?: number

  @Field(() => Number, { nullable: true, defaultValue: 0 })
  totalReviews?: number

  @Field(() => Number, { nullable: true })
  percentageDiscount?: number | null

  @Field(() => GraphQLJSONObject, { nullable: true })
  attributes?: Record<string, string | string[]>

  @Field(() => Boolean, { nullable: true, defaultValue: false })
  isAddedToFav?: boolean

  @Field(() => Date, { nullable: true })
  createdAt: Date
}

@ObjectType({ description: 'Products reviews fetch' })
export class Review {
  @Field(() => String)
  id: string

  @Field(() => String, { nullable: true })
  review?: string

  @Field(() => Product, { nullable: true })
  product?: Product

  @Field(() => User, { nullable: true })
  user?: User

  @Field(() => Number, { nullable: true })
  rating?: number

  @Field(() => [User], { nullable: true, defaultValue: [] })
  likes?: User[]

  @Field(() => [User], { nullable: true, defaultValue: [] })
  dislikes?: User[]

  @Field(() => [Media], { nullable: true })
  media?: Media[]

  @Field(() => Boolean, { nullable: true, defaultValue: true })
  isImages?: boolean

  @Field(() => Date, { nullable: true })
  createdAt: Date

  @Field(() => Date, { nullable: true })
  updatedAt: Date
}

@ObjectType()
class RatingCount {
  @Field(() => Int)
  rating: number

  @Field(() => Int)
  count: number
}

@ObjectType()
export class ReviewPageInfo {
  @Field(() => String, { nullable: true })
  endCursor?: string | null

  @Field(() => Boolean)
  hasNextPage: boolean

  @Field(() => Int)
  totalCount: number

  @Field(() => Float, { nullable: true, defaultValue: 0 })
  avgRating?: number

  @Field(() => Int, { nullable: true, defaultValue: 0 })
  totalRatings?: number

  @Field(() => Int, { nullable: true, defaultValue: 0 })
  totalReviews?: number

  @Field(() => RatingCount, { nullable: true })
  ratingCounts?: RatingCount

  @Field(() => GraphQLJSONObject, { nullable: true })
  ratingPercentage?: Record<string, number | string[]>
}

@ObjectType()
export class ReviewProductImage {
  @Field(() => String)
  id: string

  @Field(() => Product, { nullable: true })
  product?: Product

  @Field(() => [Media])
  images: Media[]

  @Field(() => User, { nullable: true })
  user?: User

  @Field(() => Date, { nullable: true })
  createdAt: Date

  @Field(() => Date, { nullable: true })
  updatedAt: Date
}

@ObjectType()
export class ReviewsListResponse {
  @Field(() => [Review], { defaultValue: [] })
  reviewList: Review[]

  @Field()
  pageInfo: ReviewPageInfo
}

@ObjectType()
export class ProductImagesInfo {
  @Field(() => String, { nullable: true })
  endCursor?: string

  @Field(() => Boolean)
  hasNextPage: boolean

  @Field(() => Int)
  totalCount: number
}

@ObjectType()
export class ReviewProductImagesResponse {
  @Field(() => [ReviewProductImage], { defaultValue: [] })
  list: ReviewProductImage[]

  @Field()
  pageInfo: ProductImagesInfo
}

@ObjectType()
export class FavouriteProducts {
  @Field(() => String)
  id: string

  @Field(() => Product, { nullable: true })
  product?: Product

  @Field(() => User, { nullable: true })
  user?: User

  @Field(() => Date, { nullable: true })
  createdAt: Date

  @Field(() => Date, { nullable: true })
  updatedAt: Date
}

@ObjectType()
export class ShopProductsResponse {
  @Field(() => [Product], { nullable: true })
  products: Product[]

  @Field(() => PageInfo, { nullable: true })
  pageInfo: PageInfo

  @Field()
  onBoardingStatus: ShopOnboardingStatus

  @Field(() => Number, { defaultValue: 0 })
  followersCount: number
}

@ObjectType()
export class FavouriteProductsResponse {
  @Field(() => [Product], { nullable: true })
  products?: Product[] | null

  @Field()
  pageInfo: PageInfo
}

@ObjectType()
export class ProductsResponse {
  @Field(() => [Product], { nullable: true })
  products?: Product[] | null

  @Field()
  pageInfo: PageInfo
}

@ObjectType()
export class Filter {
  @Field({ nullable: true })
  name: string

  @Field({ nullable: true })
  count: number

  @Field(() => String, { nullable: true })
  image?: string
}

@ObjectType()
export class DiscountedCount {
  @Field({ nullable: true })
  discounted: number

  @Field({ nullable: true })
  without_discount: number

  @Field({ nullable: true })
  all: number
}

@ObjectType()
export class VerifiedCount {
  @Field({ nullable: true })
  verified: number

  @Field({ nullable: true })
  not_verified: number

  @Field({ nullable: true })
  all: number
}

@ObjectType()
export class Color {
  @Field({ nullable: true })
  name: string

  @Field({ nullable: true })
  count: number
}

@ObjectType()
class PlaceCount {
  @Field()
  name: string

  @Field()
  count: number

  @Field(() => Boolean, { nullable: true })
  popular?: boolean
}

// Define CountyPlaceCount type
@ObjectType()
export class CountyPlaceCount {
  @Field()
  countyName: string

  @Field(() => [PlaceCount])
  places: PlaceCount[]

  @Field(() => Number, { defaultValue: 0 })
  countyCount: number

  @Field(() => ID, { nullable: true })
  id?: string | null
}

@ObjectType()
export class CategoryProductsResponse {
  @Field(() => [Product], { nullable: true })
  products?: Product[]

  @Field(() => [Filter])
  types: Filter[]

  /*  @Field(() => [Filter])
    brands: Filter[]

    @Field(() => [Filter])
    colors?: Filter[]

    @Field(() => DiscountedCount, { nullable: true })
    discounted?: DiscountedCount | null

    @Field(() => [Filter])
    attributes: Filter[]

    @Field(() => VerifiedCount, { nullable: true })
    verfiedCounts?: VerifiedCount | null

    // Add countyPlaceCounts field
    @Field(() => [CountyPlaceCount])
    countyPlaceCounts: CountyPlaceCount[] */

  @Field()
  pageInfo: PageInfo
}

export interface HomeAdProductWithActiveFlag {
  product: Product
  isActive: boolean
  adId: string
}

@ObjectType()
export class ProductWithActiveFlag extends Product {
  @Field(() => Boolean)
  isActive: boolean

  @Field(() => ID)
  adId: string
}

@ObjectType()
export class HomeAdProductsResponse {
  @Field(() => [ProductWithActiveFlag], { nullable: true })
  products?: HomeAdProductWithActiveFlag[] | null

  @Field()
  pageInfo: PageInfo
}

@ObjectType()
export class CategoryFields {
  @Field(() => String)
  name: string

  @Field(() => Boolean, { defaultValue: true })
  live?: boolean

  @Field(() => String, { nullable: true })
  valueType?: string

  @Field(() => [String], { nullable: true })
  options?: string[] | null
}

@ObjectType()
class FilterOption {
  @Field()
  name: string

  @Field()
  count: number
}

@ObjectType()
export class PageInfoP {
  @Field(() => String, { nullable: true })
  endCursor?: string

  @Field(() => Boolean)
  hasNextPage: boolean

  @Field(() => Int)
  totalCount: number

  @Field(() => GraphQLJSONObject, { nullable: true })
  filterResponse?: Record<string, FilterOption[]>
}

@ObjectType()
export class Filters {
  @Field(() => String, { nullable: true })
  endCursor?: string

  @Field(() => GraphQLJSONObject, { nullable: true })
  atrributesResponse?: Record<string, FilterOption[]>
}

@ObjectType()
export class TypeProductsResponse {
  @Field(() => [Product], { nullable: true })
  products?: Product[]

  @Field()
  pageInfo: PageInfoP

  @Field(() => [CountyPlaceCount])
  countyPlaceCounts: CountyPlaceCount[]

  @Field(() => VerifiedCount, { nullable: true })
  verfiedCounts?: VerifiedCount | null
}

@ObjectType()
export class CategoriesOpsResponse {
  @Field(() => [Category], { nullable: true })
  categories?: Category[]

  @Field(() => [String], { nullable: true })
  categoryFilters?: string[] | null

  @Field()
  pageInfo: PageInfo
}

@ObjectType()
export class ProductView {
  @Field(() => Product, { nullable: true })
  product?: Product

  @Field(() => Date, { nullable: true })
  viewedAt: Date

  @Field(() => String, { nullable: true })
  public viewerId?: string
}

@ObjectType()
export class SingleProductViewEntry {
  @Field(() => Date, { nullable: true })
  viewedAt?: Date

  @Field(() => String, { nullable: true })
  viewerId?: string
}

@ObjectType()
export class ProductViewResponse {
  @Field(() => Product)
  product!: Product

  @Field(() => [SingleProductViewEntry])
  views!: SingleProductViewEntry[]

  @Field(() => Number, { defaultValue: 0, nullable: true })
  viewsCount?: number | null
}
