import { Arg, Authorized, Ctx, Mutation, Query, Resolver } from 'type-graphql'
import {
  CategoriesOpsResponse,
  Category,
  CategoryFields,
  CategoryProductsResponse,
  FavouriteProductsResponse,
  type HomeAdProductWithActiveFlag,
  HomeAdProductsResponse,
  ParentCategory,
  Product,
  ProductWithActiveFlag,
  ProductsResponse,
  Review,
  ReviewProductImage,
  ReviewProductImagesResponse,
  ReviewsListResponse,
  ShopProductsResponse,
  TypeProductsResponse,
  ProductViewResponse,
} from '../domain/product/Product'
import {
  CategoryDTO,
  CategoryProductsFiltersDTO,
  HomeAdFiltersDTO,
  ProductPayload,
  ProductReviewsPayload,
  ProductViewFilter,
  ProductsFilter,
  ProductsTypeFiltersDTO,
  ReviewProductImageDTO,
  UpdateProductPayload,
} from '../domain/product/dto'
import type { Shop } from '../domain/users/Shop'
import { User } from '../domain/users/User'
import { HomeAdProductModel, ProductModel } from '../entities/Product'
import UserModel from '../entities/User'
import { ProductService } from '../services/ProductService'
import { UserService } from '../services/UserService'
import type ShopiContext from '../types/context'
import { role } from '../types/enums'
import { decodeAccessToken } from '../utils/Auth'
import { Container } from '../utils/DIContainer'
import { handleErrorResponse } from '../utils/graphql'

@Resolver(User)
export class ProductResolver {
  private productService = Container.get(ProductService)
  private userService = Container.get(UserService)

  @Query(() => [Product])
  async searchHomeProducts(
    @Arg('search') search: string,
  ): Promise<Product[] | null> {
    return this.productService.searchHomeProducts(search)
  }

  @Query(() => [Category])
  async getCategories(
    @Arg('parentCategoryId') parentCategoryId: string,
    @Arg('isAdmin', { nullable: true }) isAdmin: boolean,
  ): Promise<Category[]> {
    return this.productService.getCategories(parentCategoryId, isAdmin)
  }

  @Query(() => ProductsResponse)
  async getLandingProducts(
    @Ctx() { authorization }: ShopiContext,
    @Arg('cursor', { nullable: true }) cursor?: string,
  ): Promise<ProductsResponse> {
    let user: any
    if (authorization) {
      user = decodeAccessToken(authorization as string)
    }

    return this.productService.getLandingProducts(cursor, user?.id)
  }

  @Query(() => [ParentCategory])
  async getMainCategories(
    @Ctx() { authorization }: ShopiContext,
    @Arg('sell', { nullable: true }) sell: boolean,
  ): Promise<ParentCategory[]> {
    let isAdmin = false

    if (authorization) {
      try {
        const user = decodeAccessToken(authorization as string)
        isAdmin = user?.roles?.includes(role.ADMIN) ?? false
      } catch (_error) {
        throw handleErrorResponse(401, 'Invalid or expired token')
      }
    }

    try {
      return await this.productService.getMainCategories(sell, isAdmin)
    } catch (_error) {
      throw handleErrorResponse(500, 'Error fetching main categories')
    }
  }

  @Mutation(() => ParentCategory)
  async createParentCategory(
    @Arg('name') name: string,
    @Arg('image') image: string,
  ): Promise<ParentCategory> {
    return this.productService.createParentCategory(name, image)
  }

  @Mutation(() => ParentCategory)
  async toggleParentCategoryLive(@Arg('id') id: string): Promise<ParentCategory> {
    return this.productService.toggleParentCategoryLive(id)
  }

  @Mutation(() => Category)
  async toggleCategoryLive(@Arg('id') id: string): Promise<Category> {
    return this.productService.toggleCategoryLive(id)
  }

  @Mutation(() => ParentCategory)
  async deleteParentCategory(@Arg('id') id: string): Promise<ParentCategory> {
    return this.productService.deleteParentCategory(id)
  }

  @Mutation(() => Category)
  async deleteCategory(@Arg('id') id: string): Promise<Category> {
    return this.productService.deleteCategory(id)
  }

  @Mutation(() => Product)
  async postProduct(
    @Ctx() { authorization }: ShopiContext,
    @Arg('payload', () => ProductPayload) payload: ProductPayload,
  ): Promise<Product> {
    if (!authorization) {
      throw new Error('Authorization token is missing')
    }

    let user: User
    try {
      user = decodeAccessToken(authorization as string)
    } catch (_error) {
      throw handleErrorResponse(500, 'Error decoding token')
    }

    if (!user || !user.id) {
      throw new Error('Invalid user')
    }

    let shop: Shop | null
    try {
      shop = await this.userService.findExistingShop({ id: user.id })
    } catch (_error) {
      throw handleErrorResponse(500, 'Error finding shop')
    }

    if (!shop) {
      throw handleErrorResponse(404, 'Shop not found')
    }

    try {
      return await this.productService.postProduct(payload, shop.id)
    } catch (_error) {
      throw handleErrorResponse(500, 'Error posting product')
    }
  }

  @Mutation(() => Product)
  async approveProduct(@Arg('productId') productId: string): Promise<Product> {
    return this.productService.approveProduct(productId)
  }

  @Mutation(() => Product)
  async addHomeAdProduct(
    @Arg('productId') productId: string,
  ): Promise<Product | null> {
    const productAlreadyAdded = (await HomeAdProductModel.findOne({
      product: productId,
    })) as Product

    const product = (await ProductModel.findOne({ _id: productId })) as Product

    if (!product.approved) {
      throw handleErrorResponse(
        500,
        'This product is not approved hence cannot be added.Approve first',
      )
    }

    if (!product.inStock) {
      throw handleErrorResponse(500, 'This product is not in stock')
    }

    if (productAlreadyAdded) {
      throw handleErrorResponse(500, 'Product Already Added as  home Ad')
    }

    if (!product.video) {
      throw handleErrorResponse(500, 'This  product has no video')
    }

    return this.productService.addHomeAdProduct(productId)
  }

  @Mutation(() => String)
  async activateHomeAdProduct(@Arg('productId') productId: string): Promise<string> {
    const ad = await HomeAdProductModel.findOne({
      product: productId,
    })

    if (!ad) {
      throw handleErrorResponse(
        500,
        'This  product has not been added to home ads list',
      )
    }

    return this.productService.activateHomeAdProduct(productId)
  }

  @Mutation(() => ProductWithActiveFlag)
  async deleteHomeAdProduct(
    @Arg('adId') adId: string,
  ): Promise<HomeAdProductWithActiveFlag> {
    return this.productService.deleteHomeAdProduct(adId)
  }

  @Query(() => Product, { nullable: true, defaultValue: null })
  async getHomeAdProduct(): Promise<Product | null> {
    return this.productService.getHomeAdProduct()
  }

  @Query(() => HomeAdProductsResponse, { nullable: true, defaultValue: null })
  async getAllHomeAdProduct(
    @Arg('filters', () => HomeAdFiltersDTO) filters: HomeAdFiltersDTO,
  ): Promise<HomeAdProductsResponse | null> {
    return this.productService.getAllHomeAdProduct(filters)
  }

  @Query(() => Product)
  async getProductBySlug(
    @Ctx() { authorization }: ShopiContext,
    @Arg('slug') slug: string,
  ): Promise<Product> {
    let userId: string | undefined

    if (authorization) {
      const user = decodeAccessToken(authorization as string)
      userId = user?.id
    }

    return this.productService.getProductBySlug(slug, userId)
  }

  @Mutation(() => Review)
  async addProductReview(
    @Ctx() { authorization }: ShopiContext,
    @Arg('payload', () => ProductReviewsPayload) payload: ProductReviewsPayload,
  ): Promise<Review> {
    if (!authorization) {
      throw handleErrorResponse(401, 'Authorization token is missing')
    }

    let user: User
    try {
      user = decodeAccessToken(authorization as string)
    } catch (_error) {
      throw handleErrorResponse(500, 'Error decoding token')
    }

    if (!user || !user.id) {
      throw handleErrorResponse(401, 'Invalid user')
    }

    let userFromDb: User | null
    try {
      userFromDb = (await UserModel.findById(user.id)) as User
    } catch (_error) {
      throw handleErrorResponse(500, 'Error fetching user from database')
    }

    if (!userFromDb) {
      throw handleErrorResponse(
        404,
        'User not found. It appears that your account has been removed from our records.',
      )
    }

    try {
      return await this.productService.addProductReview(payload, user.id)
    } catch (_error) {
      throw handleErrorResponse(500, 'Error adding product review')
    }
  }

  @Query(() => ReviewsListResponse)
  async getProductReviews(
    @Arg('productId') productId: string,
    @Arg('cursor', { nullable: true }) cursor?: string,
  ): Promise<ReviewsListResponse | null> {
    return this.productService.getProductReviews(productId, cursor)
  }

  @Mutation(() => Review)
  async likeReview(
    @Ctx() { authorization }: ShopiContext,
    @Arg('reviewId') reviewId: string,
  ): Promise<Review> {
    if (!authorization) {
      throw handleErrorResponse(401, 'Authorization token is missing')
    }

    let user: User
    try {
      user = decodeAccessToken(authorization as string)
    } catch (_error) {
      throw handleErrorResponse(500, 'Error decoding token')
    }

    if (!user || !user.id) {
      throw handleErrorResponse(401, 'Invalid user')
    }

    let userFromDb: User | null
    try {
      userFromDb = (await UserModel.findById(user.id)) as User
    } catch (_error) {
      throw handleErrorResponse(500, 'Error fetching user from database')
    }

    if (!userFromDb) {
      throw handleErrorResponse(
        404,
        'User not found. It appears that your account has been removed from our records.',
      )
    }

    try {
      return await this.productService.likeReview(reviewId, user.id)
    } catch (_error) {
      throw handleErrorResponse(500, 'Error liking review')
    }
  }

  @Mutation(() => Review)
  async dislikeReview(
    @Ctx() { authorization }: ShopiContext,
    @Arg('reviewId') reviewId: string,
  ): Promise<Review> {
    if (!authorization) {
      throw handleErrorResponse(401, 'Authorization token is missing')
    }

    let user: User
    try {
      user = decodeAccessToken(authorization as string)
    } catch (_error) {
      throw handleErrorResponse(500, 'Error decoding token')
    }

    if (!user || !user.id) {
      throw handleErrorResponse(401, 'Invalid user')
    }

    try {
      return await this.productService.dislikeReview(reviewId, user.id)
    } catch (_error) {
      throw handleErrorResponse(500, 'Error disliking review')
    }
  }

  @Query(() => [Product])
  async getUsersProducts(
    @Ctx() { authorization }: ShopiContext,
  ): Promise<Product[]> {
    if (!authorization) {
      throw handleErrorResponse(401, 'Authorization token is missing')
    }

    let user: User
    try {
      user = decodeAccessToken(authorization as string)
    } catch (_error) {
      throw handleErrorResponse(500, 'Error decoding token')
    }

    if (!user || !user.id) {
      throw handleErrorResponse(401, 'Invalid user')
    }

    let shop: Shop | null
    try {
      shop = await this.userService.findExistingShop({ id: user.id })
    } catch (_error) {
      throw handleErrorResponse(500, 'Error finding shop')
    }

    if (!shop) {
      throw handleErrorResponse(404, 'Shop not found')
    }

    try {
      const products = await this.productService.getUsersProducts(shop.id)
      return products || [] // Return an empty array if no products are found
    } catch (_error) {
      throw handleErrorResponse(500, 'Error fetching products')
    }
  }

  @Authorized('ADMIN')
  @Query(() => ProductsResponse, { nullable: true })
  async getAllProducts(
    @Arg('filters', () => ProductsFilter) filters: ProductsFilter,
  ): Promise<ProductsResponse | null> {
    return this.productService.getAllProducts(filters)
  }

  @Query(() => ReviewProductImagesResponse, { nullable: true })
  async getProductReviewImages(
    // @Ctx() { authorization }: ShopiContext,
    @Arg('productId') productId: string,
    @Arg('cursor', { nullable: true }) cursor: string,
  ): Promise<ReviewProductImagesResponse | null> {
    // const user = decodeAccessToken(authorization as string)
    return this.productService.getProductReviewImages(productId, cursor)
  }

  @Mutation(() => ReviewProductImage)
  async addProductReviewImages(
    @Ctx() { authorization }: ShopiContext,
    @Arg('payload', () => ReviewProductImageDTO) payload: ReviewProductImageDTO,
  ): Promise<ReviewProductImage> {
    if (!authorization) {
      throw handleErrorResponse(401, 'Authorization token is missing')
    }

    let user: User
    try {
      user = decodeAccessToken(authorization as string)
    } catch (_error) {
      throw handleErrorResponse(500, 'Error decoding token')
    }

    if (!user || !user.id) {
      throw handleErrorResponse(401, 'Invalid user')
    }

    const payloadData = {
      ...payload,
      user: user.id,
    }

    try {
      return await this.productService.addProductReviewImages(payloadData)
    } catch (_error) {
      throw handleErrorResponse(500, 'Error adding product review images')
    }
  }

  @Mutation(() => Product, { nullable: true })
  async addProductToFavsList(
    @Ctx() { authorization }: ShopiContext,
    @Arg('product') product: string,
  ): Promise<Product | null> {
    if (!authorization) {
      throw handleErrorResponse(401, 'Authorization token is missing')
    }

    let user: User
    try {
      user = decodeAccessToken(authorization as string)
    } catch (_error) {
      throw handleErrorResponse(500, 'Error decoding token')
    }

    if (!user || !user.id) {
      throw handleErrorResponse(401, 'Invalid user')
    }

    let userFromDb: User | null
    try {
      userFromDb = (await UserModel.findById(user.id)) as User
    } catch (_error) {
      throw handleErrorResponse(500, 'Error finding user in database')
    }

    if (!userFromDb) {
      throw handleErrorResponse(
        404,
        'User not found. It appears that your account has been removed from our records.',
      )
    }

    const payloadData = {
      product,
      user: user.id,
    }

    try {
      return await this.productService.addProductToFavsList(payloadData)
    } catch (_error) {
      throw handleErrorResponse(500, 'Error adding product to favorites list')
    }
  }

  @Query(() => ReviewProductImagesResponse, { nullable: true })
  async getFavProducts(
    // @Ctx() { authorization }: ShopiContext,
    @Arg('productId') productId: string,
    @Arg('cursor', { nullable: true }) cursor: string,
  ): Promise<ReviewProductImagesResponse | null> {
    // const user = decodeAccessToken(authorization as string)
    return this.productService.getProductReviewImages(productId, cursor)
  }

  @Query(() => Boolean)
  async isAddedToFavList(
    @Ctx() { authorization }: ShopiContext,
    @Arg('product') product: string,
  ): Promise<boolean> {
    if (!authorization) {
      throw handleErrorResponse(401, 'Authorization token is missing')
    }

    let user: User
    try {
      user = decodeAccessToken(authorization as string)
    } catch (_error) {
      throw handleErrorResponse(500, 'Error decoding token')
    }

    if (!user || !user.id) {
      // If user is not valid, check if the product is in the favorites list without user context
      try {
        return await this.productService.isAddedToFavList(product)
      } catch (_error) {
        throw handleErrorResponse(500, 'Error checking favorites list')
      }
    }

    // If user is valid, check if the product is in the favorites list with user context
    try {
      return await this.productService.isAddedToFavList(product, user.id)
    } catch (_error) {
      throw handleErrorResponse(500, 'Error checking favorites list')
    }
  }

  @Query(() => ShopProductsResponse, { nullable: true })
  async getMyShopProducts(
    @Ctx() { authorization }: ShopiContext,
    @Arg('cursor', { nullable: true }) cursor?: string,
    @Arg('shopId', { nullable: true }) shopId?: string,
    @Arg('productId', { nullable: true }) productId?: string,
    @Arg('query', { nullable: true }) query?: string,
    @Arg('sortValue', { nullable: true }) sortValue?: string,
    @Arg('status', { nullable: true }) status?: string,
  ): Promise<ShopProductsResponse | null> {
    let user: User | undefined

    // Decode user from token if authorization is present
    if (authorization) {
      try {
        user = decodeAccessToken(authorization as string)
      } catch (_error) {
        throw handleErrorResponse(500, 'Error decoding token')
      }

      if (!user || !user.id) {
        throw handleErrorResponse(401, 'Invalid user')
      }
    }

    // If shopId is explicitly provided, use it to fetch products
    if (shopId) {
      try {
        return await this.productService.getMyShopProducts({
          shopId,
          cursor,
          productId,
          query,
          sortValue,
          status,
          userId: user?.id ?? '',
        })
      } catch (_error) {
        throw handleErrorResponse(
          500,
          'Error fetching products for the specified shop',
        )
      }
    }

    // If shopId is not provided, ensure authorization is present
    if (!authorization) {
      throw handleErrorResponse(401, 'Authorization token is missing')
    }

    // Fetch shop owned by the user
    let shop: Shop | null
    try {
      shop = await this.userService.findExistingShop({ id: user!.id })
    } catch (_error) {
      throw handleErrorResponse(500, 'Error finding shop')
    }

    if (!shop) {
      throw handleErrorResponse(404, 'Shop not found')
    }

    try {
      return await this.productService.getMyShopProducts({
        shopId: shop.id,
        cursor,
        productId,
        query,
        sortValue,
        status,
        userId: user!.id,
      })
    } catch (_error) {
      throw handleErrorResponse(500, 'Error fetching products for your shop')
    }
  }

  @Authorized('USER')
  @Query(() => FavouriteProductsResponse, { nullable: true })
  async getMyFavouritesProducts(
    @Ctx() { authorization }: ShopiContext,
    @Arg('cursor', { nullable: true }) cursor?: string,
    @Arg('query', { nullable: true }) query?: string,
  ): Promise<FavouriteProductsResponse | null> {
    if (!authorization) {
      throw handleErrorResponse(401, 'Authorization token is missing')
    }

    let user: User
    try {
      user = decodeAccessToken(authorization as string)
    } catch (_error) {
      throw handleErrorResponse(500, 'Error decoding token.')
    }

    if (!user || !user.id) {
      throw handleErrorResponse(401, 'Invalid user')
    }

    try {
      return await this.productService.getMyFavouritesProducts(
        user.id,
        cursor,
        query,
      )
    } catch (_error) {
      throw handleErrorResponse(500, 'Error fetching favorite products')
    }
  }

  @Query(() => ProductsResponse, { nullable: true })
  async getParentCategoryProducts(
    @Arg('cursor', { nullable: true }) cursor: string,
    @Arg('categories', () => [String], { nullable: true }) categories: string[],
  ): Promise<ProductsResponse | null> {
    return this.productService.getParentCategoryProducts(categories, cursor)
  }

  @Query(() => ProductsResponse, { nullable: true })
  async getRelatedProducts(
    @Arg('cursor', { nullable: true }) cursor: string,
    @Arg('type', () => String, { nullable: true }) type: string,
    @Arg('productId', () => String) productId: string,
    @Arg('shopId', () => String, { nullable: true }) shopId: string,
  ): Promise<ProductsResponse | null> {
    return this.productService.getRelatedProducts(type, productId, cursor, shopId)
  }

  @Query(() => CategoryProductsResponse, { nullable: true })
  async fetchSpecificCategoryProducts(
    @Arg('category', () => String) category: string,
    @Arg('cursor', { nullable: true }) cursor: string,
    @Arg('filters', () => CategoryProductsFiltersDTO, { nullable: true })
    @Ctx()
    { authorization }: ShopiContext,

    filters: CategoryProductsFiltersDTO,
  ): Promise<CategoryProductsResponse | null> {
    let user: any
    if (authorization) {
      user = decodeAccessToken(authorization as string)
    }
    return this.productService.fetchSpecificCategoryProducts(
      category,
      cursor,
      filters,
      user?.id,
    )
  }

  @Authorized('USER', 'ADMIN')
  @Mutation(() => Product)
  async updateProduct(
    @Arg('payload', () => UpdateProductPayload) payload: UpdateProductPayload,
  ): Promise<Product> {
    return this.productService.updateProduct(payload)
  }

  @Authorized('ADMIN')
  @Mutation(() => Product)
  async updateParentCategoryBrands(
    @Arg('id') id: string,
    @Arg('brands', () => [String]) brands: string[],
  ): Promise<ParentCategory> {
    return this.productService.updateParentCategoryBrands(id, brands)
  }

  @Authorized('ADMIN')
  @Mutation(() => Product)
  async updateParentCategoryColors(
    @Arg('id') id: string,
    @Arg('colors', () => [String]) colors: string[],
  ): Promise<ParentCategory> {
    return this.productService.updateParentCategoryColors(id, colors)
  }

  @Authorized('USER', 'ADMIN')
  @Mutation(() => Product)
  async deleteProduct(@Arg('productId') productId: string): Promise<Product> {
    return this.productService.deleteProduct(productId)
  }

  @Authorized('USER', 'ADMIN')
  @Mutation(() => Product)
  async toggleProductStock(@Arg('productId') productId: string): Promise<Product> {
    return this.productService.toggleProductStock(productId)
  }

  @Mutation(() => Category)
  async createCategory(
    @Arg('name') name: string,
    @Arg('image') image: string,
    @Arg('parentCategory') parentCategory: string,
    @Arg('type') type: string,
  ): Promise<Category> {
    return this.productService.createCategory(name, image, parentCategory, type)
  }

  @Authorized('ADMIN')
  @Mutation(() => Category)
  async updateCategoryFields(
    @Arg('payload') payload: CategoryDTO,
  ): Promise<Category> {
    return this.productService.updateCategoryFields(payload)
  }

  @Query(() => [CategoryFields])
  async getCategoryFields(
    @Arg('categoryId') categoryId: string,
    @Ctx() { authorization }: ShopiContext,
  ): Promise<CategoryFields[]> {
    // Decode token only if authorization is provided
    const userRoles: role[] | undefined = authorization
      ? decodeAccessToken(authorization as string)?.roles
      : undefined

    return this.productService.getCategoryFields(categoryId, userRoles)
  }

  @Authorized('ADMIN')
  @Mutation(() => String)
  async deleteCategoryFields(
    @Arg('name') name: string,
    @Arg('categoryId') categoryId: string,
  ): Promise<string> {
    return this.productService.deleteCategoryFields(name, categoryId)
  }

  @Mutation(() => String)
  async toggleCategoryFieldLive(
    @Arg('name') name: string,
    @Arg('categoryId') categoryId: string,
  ): Promise<string> {
    return this.productService.toggleCategoryFieldLive(name, categoryId)
  }

  @Query(() => CategoryFields)
  async getCategoryFieldsByName(
    @Arg('name') name: string,
    @Arg('categoryId') categoryId: string,
    @Ctx() { authorization }: ShopiContext,
  ): Promise<CategoryFields> {
    let userRoles: role[] | undefined

    console.log(userRoles)

    if (authorization) {
      const user = decodeAccessToken(authorization as string)
      userRoles = user?.roles
    }
    return this.productService.getCategoryFieldsByName(name, categoryId)
  }

  @Query(() => CategoriesOpsResponse)
  async getOpsCategories(
    @Arg('parentCategoryId') parentCategoryId: string,
    @Arg('categoryName', { nullable: true }) categoryName: string,
  ): Promise<CategoriesOpsResponse> {
    return this.productService.getOpsCategories(parentCategoryId, categoryName)
  }

  /*  @Query(() => GraphQLJSONObject, { nullable: true })
  async getProductFilters(
    @Arg('type', () => String) type: string,
    @Arg('filters', { nullable: true }) filters: ProductsTypeFiltersDTO,
  ): Promise<any | null> {
    return this.productService.getProductFilters(type, filters)
  } */

  @Query(() => TypeProductsResponse, { nullable: true })
  async getSpecificTypeProducts(
    @Arg('type', () => String) type: string,
    @Arg('cursor', { nullable: true }) cursor: string,
    @Arg('filters', { nullable: true }) filters: ProductsTypeFiltersDTO,
    @Ctx() { authorization }: ShopiContext,
  ): Promise<TypeProductsResponse | null> {
    let user: any | undefined

    if (authorization) {
      user = decodeAccessToken(authorization as string)
    }
    return this.productService.getSpecificTypeProducts(
      type,
      cursor,
      filters,
      user?.id,
    )
  }
  @Mutation(() => String)
  async viewProduct(
    @Arg('productId') productId: string,
    @Ctx() { authorization }: ShopiContext,
  ): Promise<string> {
    try {
      const user = authorization
        ? decodeAccessToken(authorization as string)
        : undefined
      const viewerId = user?.id ?? undefined

      return await this.productService.viewProduct(productId, viewerId)
    } catch (error) {
      console.error('Error in viewProduct mutation:', error)
      throw new Error('Failed to record product view')
    }
  }

  @Mutation(() => String)
  async flagProduct(
    @Arg('productId') productId: string,
    @Arg('reason') reason: string,
    @Arg('message', { nullable: true }) message: string,
    @Ctx() { authorization }: ShopiContext,
  ): Promise<string> {
    try {
      const user = authorization
        ? decodeAccessToken(authorization as string)
        : undefined

      if (!user?.id) {
        throw new Error('You must be logged in to flag a product')
      }

      return await this.productService.flagProduct(
        productId,
        user.id,
        reason,
        message,
      )
    } catch (error) {
      console.error('Error in flagProduct mutation:', error)
      throw new Error('Failed to flag product')
    }
  }

  @Query(() => ProductViewResponse)
  async getProductViews(
    @Arg('productId') productId: string,
    @Arg('filter', () => ProductViewFilter, { nullable: true })
    filter?: ProductViewFilter,
  ): Promise<ProductViewResponse> {
    return this.productService.getProductViews(productId, filter)
  }

  // Other resolver methods...
  // updateShopShipping -> product level
}
