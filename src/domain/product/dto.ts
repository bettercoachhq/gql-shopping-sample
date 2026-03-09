import { Max, Min } from 'class-validator'
import { GraphQLJSONObject } from 'graphql-scalars'
import { Field, InputType, registerEnumType } from 'type-graphql'

@InputType()
class MediaIn {
  @Field(() => String, { nullable: true })
  secure_url?: string

  @Field(() => String, { nullable: true })
  public_id?: string
}

@InputType()
export class ColorProp {
  @Field(() => String)
  name: string

  @Field(() => String)
  code: string
}

@InputType()
export class ProductsFilter {
  @Field(() => String, { nullable: true })
  cursor?: string

  @Field(() => String, { defaultValue: 'drafts', nullable: true })
  status?: string

  @Field(() => String, { nullable: true })
  query?: string
}

@InputType({ description: 'Products fields' })
export class ProductPayload {
  @Field(() => String)
  category: string

  @Field(() => String)
  title: string

  @Field(() => [MediaIn], { nullable: true })
  images?: MediaIn[]

  @Field(() => MediaIn, { nullable: true })
  video: MediaIn

  @Field(() => String, { nullable: true })
  type?: string

  @Field(() => String, { nullable: true })
  brand?: string

  @Field(() => String)
  description: string

  @Field(() => [Number])
  price: number[]

  @Field(() => Boolean, { defaultValue: false, nullable: true })
  negotiable?: boolean

  @Field(() => String, { nullable: true })
  slug?: string

  @Field(() => GraphQLJSONObject, { nullable: true })
  attributes?: Record<string, string | string[]>
}

@InputType({ description: 'Products reviews' })
export class ProductReviewsPayload {
  @Field(() => String)
  product: string

  @Field(() => String)
  review: string

  @Field(() => [MediaIn], { nullable: true })
  media?: MediaIn[]

  @Field(() => Boolean, { defaultValue: true })
  isImages: boolean

  @Min(1)
  @Max(5)
  @Field(() => Number)
  rating: number
}

@InputType({ description: 'Products reviews images' })
export class ReviewProductImageDTO {
  @Field(() => String)
  product: string

  @Field(() => [MediaIn], { nullable: true })
  images: MediaIn[]

  @Field(() => String, { nullable: true })
  user?: string
}

@InputType()
export class FavouriteProductsDTO {
  @Field(() => String, { nullable: true })
  user?: string

  @Field(() => String)
  product: string
}

@InputType()
export class AttributeFilterDTO {
  @Field(() => String)
  key: string

  @Field(() => String)
  value: string
}

@InputType()
export class CategoryProductsFiltersDTO {
  @Field(() => [String], { nullable: true })
  brands: string[] | null

  @Field(() => [String], { nullable: true })
  types: string[] | null

  @Field(() => [String], { nullable: true })
  colors: string[] | null

  @Field(() => [AttributeFilterDTO], { nullable: true })
  attributes?: AttributeFilterDTO[] | null

  @Field(() => String, { nullable: true })
  sort: string | null

  @Field(() => String, { nullable: true })
  query: string | null

  @Field(() => String, { nullable: true })
  region: string | null

  @Field(() => String, { nullable: true })
  discount: string | null

  @Field(() => Number, { nullable: true })
  condition: number | null

  @Field(() => String, { nullable: true })
  gender: string | null

  @Field(() => String, { nullable: true })
  verified: string | null

  @Field(() => [Number], { nullable: true })
  price: number[] | null
}

@InputType()
export class UpdateProductPayload {
  @Field(() => String)
  productId: string

  @Field(() => Boolean, { defaultValue: true })
  inStock: boolean

  @Field(() => Boolean, { defaultValue: true })
  live: boolean

  @Field(() => Boolean, { defaultValue: false })
  featured: boolean

  @Field(() => String)
  title: string

  @Field(() => [MediaIn], { nullable: true })
  images?: MediaIn[]

  @Field(() => MediaIn, { nullable: true })
  video: MediaIn

  @Field(() => String)
  description: string

  @Field(() => Number)
  price: number

  @Field(() => Boolean, { defaultValue: false, nullable: true })
  negotiable?: boolean
}

@InputType()
export class HomeAdFiltersDTO {
  @Field(() => String, { nullable: true })
  cursor: string | null
}

@InputType()
export class CategoryDTO {
  @Field(() => String)
  categoryId: string

  @Field(() => String)
  name: string

  @Field(() => String, { nullable: true })
  valueType?: string

  @Field(() => [String], { nullable: true })
  options?: string[] | null
}

@InputType()
export class ProductsTypeFiltersDTO {
  @Field(() => [AttributeFilterDTO], { nullable: true })
  attributes?: AttributeFilterDTO[] | null

  @Field(() => String, { nullable: true })
  sort: string | null

  @Field(() => String, { nullable: true })
  query: string | null

  @Field(() => String, { nullable: true })
  region: string | null

  @Field(() => String, { nullable: true })
  verified: string | null

  @Field(() => [Number], { nullable: true })
  price: number[] | null
}

export enum ProductViewFilter {
  ONE_DAY = 'ONE_DAY',
  SEVEN_DAYS = 'SEVEN_DAYS',
  ONE_MONTH = 'ONE_MONTH',
}

registerEnumType(ProductViewFilter, {
  name: 'ProductViewFilter',
})
