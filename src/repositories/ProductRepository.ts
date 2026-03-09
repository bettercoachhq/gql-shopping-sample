import { startSession } from 'mongoose'
// import { ObjectId } from 'mongodb'
import { Types } from 'mongoose'
import type { ClientSession, PipelineStage } from 'mongoose'
import { Service } from 'typedi'
import { getCachedCounties } from '../cachedata/counties'
import type {
  CategoriesOpsResponse,
  Category,
  Filter,
  ParentCategory,
  ProductViewResponse,
  TypeProductsResponse,
} from '../domain/product/Product'
import {
  ProductViewFilter,
  type CategoryDTO,
  type CategoryProductsFiltersDTO,
  type FavouriteProductsDTO,
  type HomeAdFiltersDTO,
  type ProductPayload,
  type ProductReviewsPayload,
  type ProductsFilter,
  type ProductsTypeFiltersDTO,
  type ReviewProductImageDTO,
  type UpdateProductPayload,
} from '../domain/product/dto'
import type { Shop } from '../domain/users/Shop'
import type { PageInfo } from '../domain/users/User'
import { CategoryModel, ParentCategoryModel } from '../entities/Category'
import { PlaceModel } from '../entities/Place'
import {
  FavouriteProductModel,
  HomeAdProductModel,
  ProductFlagModel,
  ProductModel,
  ProductViewModel,
} from '../entities/Product'
import ReviewModel, { ReviewProductImagesModel } from '../entities/Review'
import { FollowerModel, ShopModel } from '../entities/Shop'
import { type ShopOnboardingStatus, role } from '../types/enums'
import { handleErrorResponse } from '../utils/graphql'
import { slugify } from '../utils/helpers'
import type {
  CategoryFields,
  CategoryProductsResponse,
  FavouriteProductsResponse,
  HomeAdProductWithActiveFlag,
  HomeAdProductsResponse,
  Product,
  ProductImagesInfo,
  ProductsResponse,
  Review,
  ReviewProductImage,
  ReviewProductImagesResponse,
  ReviewsListResponse,
  ShopProductsResponse,
} from './../domain/product/Product'

@Service()
export class ProductRepository {
  async getMainCategories(
    _sell: boolean,
    isAdmin?: boolean,
  ): Promise<ParentCategory[]> {
    try {
      let results: ParentCategory[] = []

      if (isAdmin) {
        // Admins get everything
        results = await ParentCategoryModel.find().exec()
      } else {
        // Non-admins only get categories where `live: true` AND (if sell is true, only live: true)

        results = await ParentCategoryModel.find({ live: true }).exec()
      }

      results.sort((a, b) => {
        if (a.name === 'Others' && b.name !== 'Others') {
          return 1 // 'Others' comes after other categories
        }
        if (a.name !== 'Others' && b.name === 'Others') {
          return -1 // 'Others' comes before other categories
        }
        // Use an empty string fallback in case `name` is undefined
        return (a?.name ?? '').localeCompare(b?.name ?? '')
      })

      return results
    } catch (error) {
      console.error(error)
      throw new Error('Failed to fetch main categories')
    }
  }

  async createParentCategory(name: string, image: string): Promise<ParentCategory> {
    try {
      const cleanName = name.trim() // removes leading/trailing spaces

      const result = (await ParentCategoryModel.create({
        name: cleanName,
        image,
        slug: await slugify(name),
      })) as ParentCategory
      return result
    } catch (error) {
      console.error(error)
      throw new Error('Failed to create main category')
    }
  }

  async createCategory(
    name: string,
    image: string,
    parentCategory: string,
    type: string,
  ): Promise<Category> {
    try {
      const cleanName = name.trim() // removes leading/trailing spaces
      const cleanType = type.trim() // Trim leading/trailing spaces from type

      const result = (
        await CategoryModel.create({
          name: cleanName,
          image,
          parentCategory,
          type: cleanType,
          slug: await slugify(cleanName),
          live: true,
        })
      ).populate({
        path: 'parentCategory',
      }) as unknown as Category

      return result
    } catch (error) {
      console.error(error)
      throw new Error('Failed to create category')
    }
  }

  async updateParentCategoryBrands(
    id: string,
    brands: string[],
  ): Promise<ParentCategory> {
    try {
      const result = await ParentCategoryModel.findByIdAndUpdate(
        id,
        { brands },
        { new: true },
      ).exec()

      if (!result) {
        throw new Error(`Main category with id ${id} not found`)
      }

      return result as ParentCategory
    } catch (error) {
      console.error('Error updating main category brands:', error)
      throw new Error('Failed to update main category brands')
    }
  }

  async updateParentCategoryColors(
    id: string,
    colors: string[],
  ): Promise<ParentCategory> {
    try {
      const result = await ParentCategoryModel.findByIdAndUpdate(
        id,
        { colors },
        { new: true },
      ).exec()

      if (!result) {
        throw new Error(`Main category with id ${id} not found`)
      }

      return result as ParentCategory
    } catch (error) {
      console.error('Error updating main category brands:', error)
      throw new Error('Failed to update main category brands')
    }
  }

  async toggleParentCategoryLive(id: string): Promise<ParentCategory> {
    try {
      // Find the ParentCategory by ID
      const ParentCategory = await ParentCategoryModel.findById(id)

      // If ParentCategory not found, throw an error
      if (!ParentCategory) {
        throw new Error('ParentCategory not found')
      }

      // Toggle the value of the 'live' field
      ParentCategory.live = !ParentCategory.live

      // Save the updated ParentCategory
      const result = await ParentCategory.save()

      return result
    } catch (error) {
      console.error(error)
      throw new Error('Failed to update main category')
    }
  }

  async toggleCategoryLive(id: string): Promise<Category> {
    try {
      // Find the  by ID
      const category = await CategoryModel.findById(id)

      // If Category not found, throw an error
      if (!category) {
        throw new Error('Category not found')
      }

      // Toggle the value of the 'live' field
      category.live = !category.live

      // Save the updated Category
      const result = await category.save()

      return result as Category
    } catch (error) {
      console.error(error)
      throw new Error('Failed to update main category')
    }
  }

  async getCategories(
    parentCategoryId: string,
    isAdmin: boolean,
  ): Promise<Category[]> {
    try {
      const results = (await CategoryModel.aggregate([
        {
          $match: {
            parentCategory: new Types.ObjectId(parentCategoryId),
            ...(isAdmin ? {} : { live: true }), // Show all if admin, else only live categories
          },
        },
        {
          $lookup: {
            from: 'parentcategories',
            localField: 'parentCategory',
            foreignField: '_id',
            as: 'mainCategoryDetails',
          },
        },
        {
          $unwind: {
            path: '$mainCategoryDetails',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $addFields: {
            attributes: {
              $cond: {
                if: isAdmin,
                then: '$attributes', // Admin gets all attributes
                else: {
                  $filter: {
                    input: '$attributes',
                    as: 'attribute',
                    cond: { $eq: ['$$attribute.live', true] }, // Only live attributes for non-admin
                  },
                },
              },
            },
          },
        },
        {
          $group: {
            _id: '$name',
            categories: { $push: '$$ROOT' },
            image: { $first: '$image' },
            parentCategoryDetails: { $first: '$mainCategoryDetails' },
          },
        },
        {
          $project: {
            id: '$_id',
            name: '$_id',
            image: 1,
            live: 1,
            categories: 1,
            parentCategoryDetails: 1,
          },
        },
        {
          $sort: {
            name: 1,
          },
        },
        {
          $limit: 100,
        },
      ])) as Category[]

      return results as Category[]
    } catch (error) {
      console.error('Error fetching categories:', error)
      throw new Error('Failed to fetch categories')
    }
  }

  async getOpsCategories(
    parentCategoryId: string,
    categoryName?: string,
  ): Promise<CategoriesOpsResponse> {
    console.log(categoryName)
    const pageSize = 20
    try {
      const results = (await CategoryModel.aggregate([
        {
          $match: {
            parentCategory: new Types.ObjectId(parentCategoryId),
            ...(categoryName ? { name: categoryName } : {}), // Apply category name filter if provided
          },
        },
        {
          $lookup: {
            from: 'parentcategories',
            localField: 'parentCategory',
            foreignField: '_id',
            as: 'mainCategoryDetails',
          },
        },
        {
          $unwind: {
            path: '$mainCategoryDetails',
            preserveNullAndEmptyArrays: true,
          },
        },

        {
          $group: {
            _id: '$_id', // Group by the actual category `_id`
            name: { $first: '$name' },
            image: { $first: '$image' },
            type: { $first: '$type' }, // Include the `type` field
            live: { $first: '$live' },
            categories: {
              $push: {
                id: { $toString: '$_id' },
                name: '$name',
                image: '$image',
                type: '$type', // Include `type` in each category
                live: '$live',
              },
            },
            parentCategoryDetails: {
              $first: {
                id: { $toString: '$mainCategoryDetails._id' },
                name: '$mainCategoryDetails.name',
                image: '$mainCategoryDetails.image',
                slug: '$mainCategoryDetails.slug',
                live: '$mainCategoryDetails.live',
              },
            },
          },
        },
        {
          $project: {
            _id: 0,
            id: { $toString: '$_id' },
            name: 1,
            image: 1,
            type: 1, // Include `type` in the main category projection
            live: 1,
            categories: 1,
            // parentCategory: '$parentCategoryDetails', // Rename to match DTO
          },
        },
        {
          $sort: {
            name: 1,
          },
        },
        {
          $limit: 100,
        },
      ])) as Category[]

      const categoryFilters = await CategoryModel.distinct('name', {
        parentCategory: new Types.ObjectId(parentCategoryId),
      })

      console.log(categoryFilters)

      const hasNextPage = results.length > pageSize
      const edges = hasNextPage ? results.slice(0, -1) : results

      const totalCount = await ProductModel.countDocuments()

      const endCursor = hasNextPage ? edges[edges?.length - 1].id : null

      const pageInfo: PageInfo = {
        endCursor: endCursor || null || undefined,
        hasNextPage,
        totalCount,
      }

      return {
        categories: results,
        categoryFilters,
        pageInfo,
      }
    } catch (error) {
      console.error('Error fetching categories:', error)
      throw new Error('Failed to fetch categories')
    }
  }

  async postProduct(payload: ProductPayload, shopId: string): Promise<Product> {
    try {
      const result = (await ProductModel.create({
        ...payload,
        slug: await slugify(payload?.title),
        shop: shopId,
      })) as unknown as Product
      return result
    } catch (error) {
      console.error(error)
      throw new Error('Failed to create the product')
    }
  }

  async getLandingProducts(
    cursor: string | null | undefined,
    userId?: string,
  ): Promise<ProductsResponse> {
    try {
      const pageSize = 20

      const cursorMatch = cursor ? { _id: { $gt: new Types.ObjectId(cursor) } } : {}

      const result = (await ProductModel.aggregate([
        {
          $match: {
            approved: true,
            live: true,
          },
        },
        {
          $lookup: {
            from: 'shops',
            localField: 'shop',
            foreignField: '_id',
            as: 'shop',
          },
        },
        {
          $unwind: {
            path: '$shop',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: 'places',
            localField: 'shop.basicInfo.place',
            foreignField: '_id',
            as: 'place',
          },
        },
        {
          $unwind: {
            path: '$place',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: 'counties',
            localField: 'place.county',
            foreignField: '_id',
            as: 'county',
          },
        },
        {
          $unwind: {
            path: '$county',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: 'reviews',
            localField: '_id',
            foreignField: 'product',
            as: 'reviews',
          },
        },
        {
          $addFields: {
            averageRating: { $avg: '$reviews.rating' },
            totalReviews: { $size: '$reviews' },
          },
        },
        { $match: cursorMatch },

        ...(userId
          ? [
              {
                $lookup: {
                  from: 'favouriteproducts', //
                  let: { productId: '$_id' },
                  pipeline: [
                    {
                      $match: {
                        $expr: {
                          $and: [
                            { $eq: ['$product', '$$productId'] },
                            { $eq: ['$user', new Types.ObjectId(userId)] },
                          ],
                        },
                      },
                    },
                    { $limit: 1 },
                  ],
                  as: 'favStatus',
                },
              },
              {
                $addFields: {
                  isAddedToFav: { $gt: [{ $size: '$favStatus' }, 0] },
                },
              },
              {
                $project: {
                  favStatus: 0, // Remove the array as it's no longer needed
                },
              },
            ]
          : [{ $addFields: { isAddedToFav: false } }]),
        { $sort: { createdAt: -1 } },

        {
          $project: {
            _id: 0,
            id: '$_id',
            images: 1,
            video: 1,
            description: 1,
            price: 1,
            slug: 1,
            live: 1,
            averageRating: { $ifNull: ['$averageRating', null] },
            totalReviews: { $ifNull: ['$totalReviews', 0] },
            shop: {
              basicInfo: {
                placeName: '$place.name',
                countyName: '$county.name',
              },
            },
            isAddedToFav: 1,
          },
        },

        { $limit: pageSize },
      ])) as Product[]

      const hasNextPage = result.length > pageSize
      const edges = hasNextPage ? result.slice(0, -1) : result

      const totalCount = await ProductModel.countDocuments()

      const endCursor = hasNextPage ? edges[edges?.length - 1].id : null

      const pageInfo: PageInfo = {
        endCursor: endCursor || null || undefined,
        hasNextPage,
        totalCount,
      }

      return {
        products: edges.map((node: any) => {
          let percentageDiscount = null
          if (node?.price?.length > 1 && node?.price[0] < node?.price[1]) {
            percentageDiscount = Math.round(
              (1 - node?.price[0] / node?.price[1]) * 100,
            )
          }

          return {
            ...node,
            percentageDiscount,
          }
        }),
        pageInfo,
      }
    } catch (error) {
      console.error(error)
      throw new Error('Failed to fetch latest arrival pd')
    }
  }

  async approveProduct(productId: string): Promise<Product> {
    try {
      const product = await ProductModel.findOne({ _id: productId })
      const newApprovedValue = !product?.approved

      const result = (await ProductModel.findOneAndUpdate(
        {
          _id: productId,
        },
        { $set: { approved: newApprovedValue } },
        {
          new: true,
        },
      )) as unknown as Product
      return result
    } catch (error) {
      console.error(error)
      throw new Error('Failed to create the product')
    }
  }

  async addHomeAdProduct(productId: string): Promise<Product> {
    try {
      const result = (await HomeAdProductModel.create({
        isActive: false,
        product: productId,
      })) as unknown as Product
      return result
    } catch (_error) {
      throw new Error('Failed to add product as home ad')
    }
  }
  async activateHomeAdProduct(productId: string): Promise<string> {
    let session: ClientSession | undefined

    try {
      session = await startSession()
      session.startTransaction()

      const homeAdProduct = await HomeAdProductModel.findOne({
        product: productId,
      }).session(session)

      if (!homeAdProduct) {
        throw handleErrorResponse(400, 'Home ad product not found')
      }

      const newStatus = !homeAdProduct.isActive

      // Update the current product's active status
      await HomeAdProductModel.updateOne(
        { product: productId },
        { $set: { isActive: newStatus } },
        { session },
      )

      // If activating, deactivate all other products
      if (newStatus) {
        await HomeAdProductModel.updateMany(
          { product: { $ne: productId }, isActive: true },
          { $set: { isActive: false } },
          { session },
        )
      }

      await session.commitTransaction()
      return 'ok'
    } catch (error: any) {
      if (session?.inTransaction()) {
        await session.abortTransaction()
      }

      console.error(error)
      throw handleErrorResponse(500, 'Failed to activate home ad')
    } finally {
      session?.endSession()
    }
  }

  async getHomeAdProduct(): Promise<Product | null> {
    try {
      const homeAdProduct = await HomeAdProductModel.findOne({
        isActive: true,
      }).populate({
        path: 'product',
        select: 'slug title images video description id',
      })

      if (!homeAdProduct) {
        // Handle the case where no active home ad product is found
        return null
      }

      // Ensure that the 'product' field is populated
      const result = homeAdProduct?.product as unknown as Product
      return result
    } catch (error) {
      console.error(error)
      throw new Error('Failed to retrieve home ad product')
    }
  }

  async getAllHomeAdProduct(
    filters: HomeAdFiltersDTO,
  ): Promise<HomeAdProductsResponse | null> {
    try {
      const pageSize = 30 // Set your desired page size
      const query: any = {}

      if (filters.cursor) {
        query._id = { $lt: new Types.ObjectId(filters.cursor) }
      }
      const homeAdProducts = await HomeAdProductModel.find(query)
        .sort({ isActive: -1 })
        .limit(pageSize + 1)
        .populate({
          path: 'product',
          select:
            'slug price _id id approved type inStock category title images video description id',
        })
        .exec()

      const hasNextPage = homeAdProducts.length > pageSize
      const edges = hasNextPage ? homeAdProducts.slice(0, -1) : homeAdProducts

      // Filter out edges where product is null
      const validEdges = edges.filter((edge) => edge.product !== null)

      const endCursor = hasNextPage
        ? validEdges[validEdges.length - 1]._id.toHexString()
        : null

      const totalCount = await HomeAdProductModel.countDocuments(query)

      const pageInfo: PageInfo = {
        endCursor: endCursor || null || undefined,
        hasNextPage,
        totalCount,
      }

      return {
        products: validEdges.map((node: any) => {
          const product = node.product.toObject()
          return {
            ...product,
            id: product._id.toHexString(), // Map _id to id
            isActive: node.isActive,
            adId: node._id,
          }
        }),
        pageInfo,
      }
    } catch (error) {
      console.error(error)
      throw new Error('Failed to retrieve home ad products')
    }
  }

  async getProductBySlug(slug: string, userId?: string): Promise<Product> {
    try {
      const result = await ProductModel.aggregate([
        {
          $match: {
            slug,
          },
        },
        {
          $lookup: {
            from: 'shops',
            localField: 'shop',
            foreignField: '_id',
            as: 'shop',
          },
        },
        { $unwind: { path: '$shop', preserveNullAndEmptyArrays: true } },

        {
          $lookup: {
            from: 'users', // Assuming your user collection name is 'users'
            localField: 'shop.owner',
            foreignField: '_id',
            as: 'owner',
          },
        },
        { $unwind: { path: '$owner', preserveNullAndEmptyArrays: true } },

        {
          $lookup: {
            from: 'places', // Replace with the name of your Place collection
            localField: 'shop.basicInfo.place',
            foreignField: '_id',
            as: 'place',
          },
        },
        { $unwind: { path: '$place', preserveNullAndEmptyArrays: true } },

        {
          $lookup: {
            from: 'counties', // Replace with the name of your County collection
            localField: 'place.county',
            foreignField: '_id',
            as: 'county',
          },
        },
        { $unwind: { path: '$county', preserveNullAndEmptyArrays: true } },

        ...(userId
          ? [
              {
                $lookup: {
                  from: 'favouriteproducts', // Your favorite products collection
                  let: { productId: '$_id' },
                  pipeline: [
                    {
                      $match: {
                        $expr: {
                          $and: [
                            { $eq: ['$product', '$$productId'] },
                            { $eq: ['$user', new Types.ObjectId(userId)] },
                          ],
                        },
                      },
                    },
                    { $limit: 1 },
                  ],
                  as: 'favStatus',
                },
              },
              {
                $addFields: {
                  isAddedToFav: { $gt: [{ $size: '$favStatus' }, 0] },
                },
              },
              {
                $project: {
                  favStatus: 0, // Remove this array from the result
                },
              },
            ]
          : [{ $addFields: { isAddedToFav: false } }]),
        {
          $addFields: {
            showStock: {
              $cond: {
                if: {
                  $and: [
                    { $ne: ['$quantityRemaining', null] },
                    { $ne: ['$stockCount', null] },
                    { $lt: ['$quantityRemaining', '$stockCount'] },
                  ],
                },
                then: true,
                else: false,
              },
            },
          },
        },

        {
          $project: {
            _id: 0,
            id: '$_id',
            images: 1,
            category: 1,
            currency: 1,
            approved: 1,
            title: 1,
            video: 1,
            description: 1,
            price: 1,
            slug: 1,
            type: 1,
            brand: 1,
            negotiable: 1,
            attributes: 1,
            inStock: 1,
            live: 1,
            featured: 1,
            isAddedToFav: 1,
            createdAt: 1,
            quantityRemaining: 1,
            stockCount: 1,
            showStock: 1,
            views: 1,
            shop: {
              _id: 1,
              id: '$_id',
              verified: 1,
              reviewed: 1,
              socials: 1,
              owner: 1,
              slug: 1,
              createdAt: 1,
              basicInfo: {
                shopName: 1,
                placeName: '$place.name',
                countyName: '$county.name',
                shopBanner: 1,
              },
            },
          },
        },
      ])

      if (!result[0]) {
        throw new Error('Product not found')
      }

      const res = result[0] as unknown as Product
      let percentageDiscount = null

      if (res?.price?.length > 1 && res?.price[0] < res?.price[1]) {
        percentageDiscount = Math.round((1 - res?.price[0] / res?.price[1]) * 100)
      }

      return {
        ...res,
        percentageDiscount,
      }
    } catch (error) {
      console.error(error)
      throw new Error('Failed to retrieve the product')
    }
  }

  async addProductReview(
    payload: ProductReviewsPayload,
    user: string,
  ): Promise<Review> {
    try {
      const result = (await ReviewModel.create({
        product: payload.product,
        review: payload.review,
        rating: payload.rating,
        user,
        media: payload?.media,
      })) as unknown as Review

      return result
    } catch (error) {
      console.error(error)
      throw new Error('Failed to review the product product')
    }
  }

  async getProductReviews(
    productId: string,
    cursor: string | null | undefined,
  ): Promise<ReviewsListResponse | null> {
    const limit = 10
    try {
      const pipeline = [
        {
          $match: {
            product: new Types.ObjectId(productId),
          },
        },
        {
          $group: {
            _id: null,
            totalReviews: { $sum: 1 },
            totalRatings: {
              $sum: { $cond: [{ $ifNull: ['$rating', 0] }, 1, 0] }, // Provide a default value of 0
            },
            averageRating: { $avg: '$rating' },
            totalLikes: { $sum: { $size: '$likes' } },
            totalDislikes: { $sum: { $size: '$dislikes' } },
            ratingCounts: {
              $push: {
                rating: '$rating',
              },
            },
          },
        },
      ]

      const reviewsPipeline: PipelineStage[] = [
        {
          $match: {
            product: new Types.ObjectId(productId),
          },
        },
        {
          $sort: {
            createdAt: -1, // Sort by createdAt in descending order
            // If you want to sort by rating instead, use:
            // rating: -1
          },
        },
        {
          $lookup: {
            from: 'users',
            localField: 'user',
            foreignField: '_id',
            as: 'userDetails',
          },
        },
        {
          $lookup: {
            from: 'users',
            localField: 'likes',
            foreignField: '_id',
            as: 'userDetailsLikes',
          },
        },
        {
          $lookup: {
            from: 'users',
            localField: 'dislikes',
            foreignField: '_id',
            as: 'userDetailsdislikes',
          },
        },
        {
          $sort: {
            createdAt: -1,
          },
        },
      ]

      // Create a match stage for cursor-based pagination
      const cursorMatch = cursor ? { _id: { $lt: new Types.ObjectId(cursor) } } : {}

      const [aggregationResult, reviews] = await Promise.all([
        ReviewModel.aggregate(pipeline),
        ReviewModel.aggregate([
          { $match: cursorMatch },
          ...(reviewsPipeline as PipelineStage[]),
          { $limit: limit + 1 }, // Fetch one more than the limit to determine hasNextPage
        ]),
      ])

      let hasNextPage = false
      const formattedReviews = reviews.slice(0, limit).map((review) => {
        hasNextPage = reviews.length > limit
        return {
          id: review._id,
          review: review.review,
          rating: review.rating,
          user: review.userDetails[0],
          likes: review.userDetailsLikes,
          dislikes: review.userDetailsdislikes,
          isImages: review.sImages,
          media: review?.media,
          createdAt: review.createdAt,
          updatedAt: review.updatedAt,
        }
      })

      // Extract the endCursor
      const endCursor = hasNextPage ? String(reviews[limit - 1]._id) : null

      const ratingCounts = aggregationResult[0]?.ratingCounts || []
      const totalReviews = aggregationResult[0]?.totalReviews || 0

      const ratingPercentage: Record<string, number> = {
        '1': 0,
        '2': 0,
        '3': 0,
        '4': 0,
        '5': 0,
      }

      ratingCounts.forEach((item: any) => {
        const rating = item.rating || 0

        // Accumulate the counts for each rating value
        ratingPercentage[rating.toString()] += 1
      })

      // Calculate the percentages after accumulating the counts
      Object.keys(ratingPercentage).forEach((rating) => {
        ratingPercentage[rating] = (ratingPercentage[rating] / totalReviews) * 100
      })

      const reviewsListResponse: ReviewsListResponse = {
        reviewList: formattedReviews ?? [],
        pageInfo: {
          hasNextPage,
          totalCount: aggregationResult[0]?.totalReviews || 0,
          avgRating: aggregationResult[0]?.averageRating.toFixed(1) || 0,
          totalRatings: aggregationResult[0]?.totalRatings || 0,
          totalReviews: aggregationResult[0]?.totalReviews || 0,
          endCursor,
          ratingPercentage,
        },
      }

      return reviewsListResponse
    } catch (error) {
      console.error(error)
      throw Error('Failed to retrieve reviews for the product')
    }
  }

  async likeReview(reviewId: string, userId: string): Promise<Review> {
    try {
      // Find the review by its shopId and userId.
      const review = await ReviewModel.findOne({ _id: reviewId })
        .populate('user')
        .exec()

      if (!review) {
        throw new Error('Review not found')
      }

      // Check if the user has already liked the review.
      const userIndex = review?.likes?.findIndex(
        (likedUser) => likedUser.toString() === userId,
      )

      if (userIndex === -1) {
        // User hasn't liked the review, so add the like using Mongoose's $push.
        await ReviewModel.updateOne({ _id: reviewId }, { $push: { likes: userId } })
      } else {
        // User has already liked the review, so remove the like using Mongoose's $pull.
        await ReviewModel.updateOne({ _id: reviewId }, { $pull: { likes: userId } })
      }
      //  await ReviewModel.updateOne({ _id: reviewId }, { $push: { likes: userId } })

      // Retrieve the updated review after the update.
      const updatedReview = await ReviewModel.findOne({ _id: reviewId })

      return updatedReview as unknown as Review
    } catch (error) {
      console.error(error)
      throw new Error('Failed to like/unlike the review')
    }
  }

  async dislikeReview(reviewId: string, userId: string): Promise<Review> {
    try {
      const review = await ReviewModel.findOne({ _id: reviewId })
        .populate('user')
        .exec()

      if (!review) {
        throw new Error('Review not found')
      }

      const userIndex = review?.likes?.findIndex(
        (likedUser) => likedUser.toString() === userId,
      )
      if (userIndex === -1) {
        await ReviewModel.updateOne(
          { _id: reviewId },
          { $push: { dislikes: userId } },
        )
      } else {
        await ReviewModel.updateOne(
          { _id: reviewId },
          { $pull: { dislikes: userId } },
        )
      }

      const updatedReview = await ReviewModel.findOne({ _id: reviewId })

      return updatedReview as unknown as Review
    } catch (error) {
      console.error(error)
      throw new Error('Failed to dislike the review')
    }
  }

  async getUsersProducts(shopId: string): Promise<Product[] | null> {
    try {
      const products = await ProductModel.find({
        shop: shopId,
        approved: true,
      })

      return products as unknown as Product[]
    } catch (error) {
      console.error(error)
      throw new Error('Failed to dislike the review')
    }
  }

  async getProductReviewImages(
    productId: string,
    cursor: string,
  ): Promise<ReviewProductImagesResponse | null> {
    try {
      const pageSize = 30 // Set your desired page size
      const query: any = {}

      if (cursor) {
        query._id = { $gt: new Types.ObjectId(cursor) }
      }

      const pathsToPopulate = ['product', 'user']

      const images = await ReviewProductImagesModel.find({
        product: productId,
      })
        .sort({ _id: -1 }) // Sort in descending order based on ObjectId
        .limit(pageSize + 1) // Fetch one additional post to determine hasNextPage
        .populate(pathsToPopulate.map((path) => ({ path })))
        .exec()

      const hasNextPage = images?.length > pageSize
      const edges = hasNextPage ? images?.slice(0, -1) : images

      const endCursor = hasNextPage
        ? edges[edges.length - 1]._id.toHexString()
        : null

      let totalCount = 0
      if (edges && edges.length > 0) {
        // Calculate the total count of images in the 'images' array
        totalCount = edges.reduce(
          (count, node) => count + (node.images?.length || 0),
          0,
        )
      }

      const pageInfo: ProductImagesInfo = {
        endCursor: endCursor || null || undefined,
        hasNextPage,
        totalCount,
      }

      return {
        list: edges.map((node: any) => node),
        pageInfo,
      }
    } catch (error) {
      console.error(error)
      throw new Error('Failed to fetch images')
    }
  }

  async addProductReviewImages(
    payload: ReviewProductImageDTO,
  ): Promise<ReviewProductImage> {
    try {
      const result = (await ReviewProductImagesModel.create({
        ...payload,
        user: payload?.user,
      })) as unknown as ReviewProductImage
      return result
    } catch (error) {
      console.error(error)
      throw new Error('Failed to review the product product')
    }
  }

  async searchHomeProducts(search: string): Promise<Product[] | null> {
    try {
      const searchResults = await ProductModel.find(
        {
          $text: { $search: search },
          approved: true,
        },
        {
          score: { $meta: 'textScore' },
        },
      )
        .sort({ score: { $meta: 'textScore' } })
        .limit(10)
        .exec()

      return searchResults as unknown as Product[]
    } catch (error) {
      console.error(error)
      throw new Error('Failed to fetch products')
    }
  }

  async addProductToFavsList(
    payload: FavouriteProductsDTO,
  ): Promise<Product | null> {
    try {
      // Check if the product already exists in the favorites list
      const existingProduct = await FavouriteProductModel.findOne({
        product: payload.product,
        user: payload?.user,
      })

      if (existingProduct) {
        // If the product exists, remove it from the favorites list
        await FavouriteProductModel.findOneAndDelete({
          product: payload.product,
          user: payload?.user,
        })

        // Product removed successfully
        return null
      }
      // If the product doesn't exist, add it to the favorites list
      const result = (await FavouriteProductModel.create({
        product: payload.product,
        user: payload?.user,
      })) as unknown as Product

      // Product added successfully
      return result
    } catch (error) {
      console.error(error)
      throw new Error('Failed to toggle product in favorites')
    }
  }

  async isAddedToFavList(product: string, userId?: string): Promise<boolean> {
    try {
      const isAddedToFavs = await FavouriteProductModel.exists({
        product,
        user: userId,
      })

      return !!isAddedToFavs
    } catch (error) {
      console.error(error)
      throw new Error('Failed to fetch this favourite product')
    }
  }

  async getMyShopProducts({
    shopId,
    cursor,
    productId,
    query,
    sortValue,
    status,
    userId,
  }: {
    shopId?: string
    cursor?: string
    productId?: string
    query?: string
    sortValue?: string
    status?: string
    userId?: string
  }): Promise<ShopProductsResponse | null> {
    console.log(status, 'status', userId)
    try {
      const pageSize = 20 // Set your desired page size
      const findQuery: any = { shop: new Types.ObjectId(shopId) }
      const sortQuery: any = {}

      if (cursor) {
        findQuery._id = { $gt: new Types.ObjectId(cursor) }
      }
      if (productId) {
        findQuery._id = { $ne: new Types.ObjectId(productId) }
      }
      if (query) {
        findQuery.$text = { $search: query }
      }

      /*   if (query) {
    findQuery.$text = { $search: query, score: { $meta: 'textScore' } }
  } */

      if (status) {
        if (status === 'approved') {
          findQuery.approved = true
        } else if (status === 'waitingApproval') {
          findQuery.approved = false
        } else if (status === 'instock') {
          findQuery.inStock = true
        } else if (status === 'outofstock') {
          findQuery.inStock = false
        } else if (status === 'live') {
          findQuery.live = true
        } else if (status === 'drafts') {
          findQuery.live = false
        }
      }

      if (sortValue) {
        switch (sortValue) {
          case 'newest':
            sortQuery.createdAt = -1 // Sort by newest
            break
          case 'desc-price':
            sortQuery['price.0'] = -1 // Sort by highest price
            break
          case 'asc-price':
            sortQuery['price.0'] = 1 // Sort by lowest price
            break
          case 'discount':
            findQuery['price.1'] = { $exists: true } // Filter products with a discount
            sortQuery['price.1'] = 1 // Sort by discount price (assuming the discount is in price[1])
            break
          default:
            break
        }
      }

      const productQuery = ProductModel.find(findQuery).sort(sortQuery)

      const products = await productQuery
        .limit(pageSize + 1)
        .populate({
          path: 'shop',
          populate: {
            path: 'basicInfo.place',
            populate: {
              path: 'county',
            },
          },
        })
        .exec()

      const hasNextPage = products?.length > pageSize
      const edges = hasNextPage ? products?.slice(0, -1) : products

      const endCursor = hasNextPage
        ? edges[edges.length - 1]._id.toHexString()
        : null

      const totalCount = await ProductModel.countDocuments(findQuery)

      const favProductIds = new Set<string>()
      if (userId) {
        const favs = await FavouriteProductModel.find({
          user: userId,
          product: { $in: edges.map((p) => p._id) },
        }).select('product')
        favs.forEach((fav) => favProductIds.add(fav.product.toString()))
      }

      const pageInfo: PageInfo = {
        endCursor: endCursor || null || undefined,
        hasNextPage,
        totalCount,
      }

      const shop = (await ShopModel.findOne({
        _id: shopId,
      })) as Shop
      const followers = await FollowerModel.countDocuments({
        shop: shopId,
      })
      return {
        //  products: edges.map((node: any) => ({ ...node })),
        products: edges.map((node: any) => {
          // Calculate percentage discount

          let percentageDiscount = null
          if (node?.price?.length > 1 && node?.price[0] < node?.price[1]) {
            percentageDiscount = Math.round(
              (1 - node?.price[0] / node?.price[1]) * 100,
            )
          }

          const isAddedToFav = userId
            ? favProductIds.has(node._id.toString())
            : false

          return {
            ...node._doc,
            id: node._doc?._id,
            percentageDiscount,
            isAddedToFav,
          }
        }),
        pageInfo,
        followersCount: followers,
        onBoardingStatus: shop.onboardingStatus as ShopOnboardingStatus,
      }
    } catch (error) {
      console.error(error)
      throw new Error('Failed to fetch products')
    }
  }

  /* 
  async getMyShopProducts({
    shopId,
    cursor,
    productId,
    query,
    sortValue,
    status,
    userId,
  }: {
    shopId?: string
    cursor?: string
    productId?: string
    query?: string
    sortValue?: string
    status?: string
    userId?: string
  }): Promise<ShopProductsResponse | null> {
    console.log(userId)
    try {
      const pageSize = 20 // Set your desired page size
      const findQuery: any = { shop: new Types.ObjectId(shopId) }
      const sortQuery: any = { createdAt: -1 } // Default sorting

      if (cursor) {
        findQuery._id =
          sortValue === 'newest'
            ? { $lt: new Types.ObjectId(cursor) }
            : { $gt: new Types.ObjectId(cursor) }
      }
      if (productId) {
        findQuery._id = { $ne: new Types.ObjectId(productId) }
      }
      if (query) {
        findQuery.$text = { $search: query }
      }

      if (status) {
        if (status === 'approved') {
          findQuery.approved = true
        } else if (status === 'waitingApproval') {
          findQuery.approved = false
        } else if (status === 'instock') {
          findQuery.inStock = true
        } else if (status === 'outofstock') {
          findQuery.inStock = false
        } else if (status === 'live') {
          findQuery.live = true
        } else if (status === 'drafts') {
          findQuery.live = false
        }
      }

      if (sortValue) {
        switch (sortValue) {
          case 'newest':
            sortQuery.createdAt = -1 // Sort by newest
            break
          case 'desc-price':
            sortQuery['price.0'] = -1 // Sort by highest price
            break
          case 'asc-price':
            sortQuery['price.0'] = 1 // Sort by lowest price
            break
          case 'discount':
            findQuery['price.1'] = { $exists: true } // Only products with discounts
            sortQuery['price.1'] = 1 // Sort by discount price
            break
          default:
            console.warn(`Invalid sortValue: ${sortValue}`)
            sortQuery.createdAt = -1 // Fallback sorting
        }
      }

      //const productQuery = ProductModel.find(findQuery).sort(sortQuery)

      const aggregationPipeline: PipelineStage[] = [
        { $match: findQuery },
        {
          $facet: {
            products: [
              { $sort: sortQuery },
              { $limit: pageSize + 1 },
              {
                $lookup: {
                  from: 'shops',
                  localField: 'shop',
                  foreignField: '_id',
                  as: 'shop',
                },
              },
              { $unwind: { path: '$shop', preserveNullAndEmptyArrays: true } },
              {
                $lookup: {
                  from: 'users',
                  localField: 'shop.owner',
                  foreignField: '_id',
                  as: 'owner',
                },
              },
              { $unwind: { path: '$owner', preserveNullAndEmptyArrays: true } },
              {
                $lookup: {
                  from: 'places',
                  localField: 'shop.basicInfo.place',
                  foreignField: '_id',
                  as: 'place',
                },
              },
              { $unwind: { path: '$place', preserveNullAndEmptyArrays: true } },
              {
                $lookup: {
                  from: 'counties',
                  localField: 'place.county',
                  foreignField: '_id',
                  as: 'county',
                },
              },
              { $unwind: { path: '$county', preserveNullAndEmptyArrays: true } },
              {
                $lookup: {
                  from: 'reviews',
                  localField: '_id',
                  foreignField: 'product',
                  as: 'reviews',
                },
              },
              {
                $addFields: {
                  averageRating: { $avg: '$reviews.rating' },
                  totalReviews: { $size: '$reviews' },
                },
              },
              ...(userId
                ? [
                    {
                      $lookup: {
                        from: 'favouriteproducts', //
                        let: { productId: '$_id' },
                        pipeline: [
                          {
                            $match: {
                              $expr: {
                                $and: [
                                  { $eq: ['$product', '$$productId'] },
                                  {
                                    $eq: [
                                      '$user',
                                      userId ? new Types.ObjectId(userId) : null,
                                    ],
                                  },
                                ],
                              },
                            },
                          },
                          { $limit: 1 },
                        ],
                        as: 'favStatus',
                      },
                    },
                    {
                      $addFields: {
                        isAddedToFav: { $gt: [{ $size: '$favStatus' }, 0] },
                      },
                    },
                    {
                      $project: {
                        favStatus: 1, // Remove the array as it's no longer needed
                      },
                    },
                  ]
                : [{ $addFields: { isAddedToFav: false } }]),
              {
                $project: {
                  _id: 1,
                  id: '$_id',
                  images: 1,
                  category: 1,
                  currency: 1,
                  video: 1,
                  description: 1,
                  price: { $ifNull: ['$price', []] },
                  slug: 1,
                  type: 1,
                  brand: 1,
                  title: 1,
                  attributes: 1,
                  isAddedToFav: 1,
                  averageRating: { $ifNull: ['$averageRating', null] },
                  totalReviews: { $ifNull: ['$totalReviews', 0] },
                  shop: {
                    id: '$shop._id',
                    owner: 1,
                    basicInfo: {
                      shopName: 1,
                      placeName: '$place.name',
                      countyName: '$county.name',
                    },
                  },
                },
              },
            ],
            totalCount: [{ $count: 'totalCount' }],
            totalTypesCounts: [
              {
                $group: {
                  _id: '$type', // Group by the 'type' field
                  count: { $sum: 1 }, // Count documents in each group
                  images: { $push: '$image' }, // Collect all 'image' values into an array
                },
              },
              {
                $sort: { count: -1 }, // Sort by 'count' in descending order
              },
              {
                $project: {
                  name: '$_id', // Rename '_id' to 'name'
                  image: '$images', // Include the 'images' array
                  count: 1, // Include the 'count' field
                  _id: 0, // Exclude the '_id' field
                },
              },
            ],
          },
        },
      ]
      const aggregationResult = await ProductModel.aggregate(aggregationPipeline)
      const products = aggregationResult?.[0]?.products ?? []

      console.log(products)

      const hasNextPage = products?.length > pageSize
      const edges = hasNextPage ? products?.slice(0, -1) : products

      const endCursor = hasNextPage
        ? edges[edges.length - 1]._id.toHexString()
        : null

      // Clone the findQuery for totalCount and remove cursor-specific logic
      const totalCountQuery: any = { ...findQuery }
      if (cursor) {
        delete totalCountQuery._id // Exclude cursor condition for total count
      }

      // Count total number of documents matching the general query
      const totalCount = await ProductModel.countDocuments(totalCountQuery)

      const pageInfo: PageInfo = {
        endCursor: endCursor || null || undefined,
        hasNextPage,
        totalCount,
      }

      const shop = (await ShopModel.findOne({
        _id: shopId,
      })) as Shop

      const followers = await FollowerModel.countDocuments({
        shop: shopId,
      })

      return {
        //  products: edges.map((node: any) => ({ ...node })),
        products: edges.map((node: any) => {
          let percentageDiscount = null
          if (node?.price?.length > 1 && node?.price[0] < node?.price[1]) {
            percentageDiscount = Math.round(
              (1 - node?.price[0] / node?.price[1]) * 100,
            )
          }

          return {
            ...node, // Use node directly
            id: node._id,
            percentageDiscount,
            price: node?.price ?? [], // Ensure price is never null
          }
        }),
        pageInfo,
        followersCount: followers,
        onBoardingStatus: shop.onboardingStatus as ShopOnboardingStatus,
      }
    } catch (error) {
      console.error(error)
      throw new Error('Failed to fetch products')
    }
  }
 */
  // Pagination not working
  async getMyFavouritesProducts(
    userId: string,
    cursor?: string,
    _query?: string,
  ): Promise<FavouriteProductsResponse | null> {
    try {
      const pageSize = 20

      const cursorMatch = cursor ? { _id: { $lt: new Types.ObjectId(cursor) } } : {}

      const products = await FavouriteProductModel.aggregate([
        {
          $match: {
            user: new Types.ObjectId(userId),
            ...cursorMatch,
          },
        },
        {
          $sort: { _id: -1 }, // Sort by _id of FavouriteProduct (not product)
        },
        { $limit: pageSize + 1 },

        {
          $lookup: {
            from: 'products',
            localField: 'product',
            foreignField: '_id',
            as: 'product',
          },
        },
        { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
        { $match: { product: { $ne: null } } },

        {
          $lookup: {
            from: 'shops',
            localField: 'product.shop',
            foreignField: '_id',
            as: 'shop',
          },
        },
        { $unwind: { path: '$shop', preserveNullAndEmptyArrays: true } },

        {
          $lookup: {
            from: 'places',
            localField: 'shop.basicInfo.place',
            foreignField: '_id',
            as: 'place',
          },
        },
        { $unwind: { path: '$place', preserveNullAndEmptyArrays: true } },

        {
          $lookup: {
            from: 'counties',
            localField: 'place.county',
            foreignField: '_id',
            as: 'county',
          },
        },
        { $unwind: { path: '$county', preserveNullAndEmptyArrays: true } },

        {
          $lookup: {
            from: 'reviews',
            localField: 'product._id',
            foreignField: 'product',
            as: 'reviews',
          },
        },
        {
          $addFields: {
            averageRating: { $avg: '$reviews.rating' },
            totalReviews: { $size: '$reviews' },
          },
        },

        {
          $project: {
            id: '$product._id',
            images: '$product.images',
            video: '$product.video',
            description: '$product.description',
            price: '$product.price',
            slug: '$product.slug',
            live: '$product.live',
            averageRating: { $ifNull: ['$averageRating', null] },
            totalReviews: { $ifNull: ['$totalReviews', 0] },
            shop: {
              basicInfo: {
                shopName: '$shop.basicInfo.name',
                placeName: '$place.name',
                countyName: '$county.name',
              },
            },
          },
        },
      ])

      const hasNextPage = products.length > pageSize
      const edges = hasNextPage ? products.slice(0, -1) : products
      const endCursor = hasNextPage ? edges[edges.length - 1]._id.toString() : null

      const totalCount = await FavouriteProductModel.countDocuments({ user: userId })

      return {
        products: edges,
        pageInfo: {
          endCursor,
          hasNextPage,
          totalCount,
        },
      }
    } catch (error) {
      console.error(error)
      throw new Error('Failed to fetch favourite products')
    }
  }

  async getParentCategoryProducts(
    categories: string[],
    cursor?: string,
  ): Promise<ProductsResponse | null> {
    try {
      const pageSize = 20

      const cursorMatch = cursor ? { _id: { $lt: new Types.ObjectId(cursor) } } : {}

      const totalCountPipeline = [
        {
          $match: {
            category: { $in: categories },
            approved: true,
          },
        },
        {
          $count: 'totalCount',
        },
      ]

      const totalCountResult = await ProductModel.aggregate(totalCountPipeline)
      const totalCount =
        totalCountResult.length > 0 ? totalCountResult[0].totalCount : 0

      const result = await ProductModel.aggregate([
        {
          $match: {
            category: { $in: categories },
            ...cursorMatch,
          },
        },
        {
          $lookup: {
            from: 'shops',
            localField: 'shop',
            foreignField: '_id',
            as: 'shop',
          },
        },
        { $unwind: { path: '$shop', preserveNullAndEmptyArrays: true } },

        {
          $lookup: {
            from: 'users', // Assuming your user collection name is 'users'
            localField: 'shop.owner',
            foreignField: '_id',
            as: 'owner',
          },
        },

        { $unwind: { path: '$owner', preserveNullAndEmptyArrays: true } },

        {
          $sort: {
            _id: -1, // Assuming _id is the field you want to use for sorting
          },
        },
        {
          $lookup: {
            from: 'places',
            localField: 'shop.basicInfo.place',
            foreignField: '_id',
            as: 'place',
          },
        },

        { $unwind: { path: '$place', preserveNullAndEmptyArrays: true } },

        {
          $lookup: {
            from: 'counties',
            localField: 'place.county',
            foreignField: '_id',
            as: 'county',
          },
        },

        { $unwind: { path: '$county', preserveNullAndEmptyArrays: true } },

        {
          $lookup: {
            from: 'reviews',
            localField: '_id',
            foreignField: 'product',
            as: 'reviews',
          },
        },
        {
          $addFields: {
            averageRating: {
              $avg: '$reviews.rating',
            },
          },
        },
        {
          $project: {
            _id: 1,
            id: '$_id',
            images: 1,
            video: 1,
            description: 1,
            price: 1,
            slug: 1,
            averageRating: { $ifNull: ['$averageRating', null] },
            shop: {
              id: '$_id',
              owner: 1,
              basicInfo: {
                shopName: 1,
                placeName: '$place.name',
                countyName: '$county.name',
              },
            },
          },
        },
        {
          $limit: pageSize + 1,
        },
      ])

      const hasNextPage = result?.length > pageSize
      const edges = hasNextPage ? result?.slice(0, -1) : result

      const endCursor = hasNextPage
        ? edges[edges?.length - 1]._id.toHexString()
        : null

      const pageInfo: PageInfo = {
        endCursor: endCursor || null,
        hasNextPage,
        totalCount,
      }

      return {
        products: edges,
        pageInfo,
      }
    } catch (error) {
      console.error(error)
      throw new Error('Failed to fetch products')
    }
  }

  async getRelatedProducts(
    type: string,
    productId: string,
    cursor?: string,
    shopId?: string,
  ): Promise<ProductsResponse | null> {
    try {
      const pageSize = 20

      const cursorMatch = cursor ? { _id: { $lt: new Types.ObjectId(cursor) } } : {}

      const totalCountPipeline = [
        {
          $match: {
            type,
            _id: { $ne: new Types.ObjectId(productId) },
            shop: { $ne: new Types.ObjectId(shopId) },
            approved: true,
          },
        },
        {
          $count: 'totalCount',
        },
      ]

      const totalCountResult = await ProductModel.aggregate(totalCountPipeline)
      const totalCount =
        totalCountResult.length > 0 ? totalCountResult[0].totalCount : 0

      const result = await ProductModel.aggregate([
        {
          $match: {
            type,
            _id: { $ne: new Types.ObjectId(productId) },
            shop: { $ne: new Types.ObjectId(shopId) },
            approved: true,
            ...cursorMatch,
          },
        },
        {
          $lookup: {
            from: 'shops',
            localField: 'shop',
            foreignField: '_id',
            as: 'shop',
          },
        },
        { $unwind: { path: '$shop', preserveNullAndEmptyArrays: true } },

        {
          $lookup: {
            from: 'users', // Assuming your user collection name is 'users'
            localField: 'shop.owner',
            foreignField: '_id',
            as: 'owner',
          },
        },
        { $unwind: { path: '$owner', preserveNullAndEmptyArrays: true } },

        {
          $sort: {
            _id: -1, // Assuming _id is the field you want to use for sorting
          },
        },
        {
          $lookup: {
            from: 'places',
            localField: 'shop.basicInfo.place',
            foreignField: '_id',
            as: 'place',
          },
        },

        { $unwind: { path: '$place', preserveNullAndEmptyArrays: true } },

        {
          $lookup: {
            from: 'counties',
            localField: 'place.county',
            foreignField: '_id',
            as: 'county',
          },
        },
        { $unwind: { path: '$county', preserveNullAndEmptyArrays: true } },

        {
          $project: {
            _id: 1,
            id: '$_id',
            images: 1,
            video: 1,
            description: 1,
            price: 1,
            slug: 1,
            shop: {
              id: '$_id',
              owner: 1,
              verified: 1,
              reviewed: 1,
              socials: 1,
              slug: 1,
              onBoardingStatus: 1,
              basicInfo: {
                shopName: 1,
                placeName: '$place.name',
                countyName: '$county.name',
              },
            },
          },
        },
        {
          $limit: pageSize + 1,
        },
      ])

      const hasNextPage = result?.length > pageSize
      const edges = hasNextPage ? result?.slice(0, -1) : result

      const endCursor = hasNextPage
        ? edges[edges?.length - 1]._id.toHexString()
        : null

      const pageInfo: PageInfo = {
        endCursor: endCursor || null,
        hasNextPage,
        totalCount,
      }

      return {
        // products: edges,
        products: edges.map((node: any) => {
          // Calculate percentage discount
          let percentageDiscount = null
          if (node?.price?.length > 1 && node?.price[0] < node?.price[1]) {
            percentageDiscount = Math.round(
              (1 - node?.price[0] / node?.price[1]) * 100,
            )
          }

          return {
            ...node,
            percentageDiscount,
          }
        }),
        pageInfo,
      }
    } catch (error) {
      console.error(error)
      throw new Error('Failed to fetch products')
    }
  }

  async getAllProducts(filters: ProductsFilter): Promise<ProductsResponse | null> {
    try {
      const pageSize = 20 // Set your desired page size
      const query: any = {}
      const statusQuery: any = {}

      if (filters.cursor) {
        query._id = { $lt: new Types.ObjectId(filters.cursor) }
      }

      // Text search query
      if (filters?.query) {
        query.$text = { $search: filters.query }
      }

      if (filters.status) {
        if (filters.status === 'approved') {
          query.approved = true
        } else if (filters.status === 'pending') {
          query.approved = false
        }
      }

      if (filters.status) {
        if (filters.status === 'approved') {
          statusQuery.approved = true
        } else if (filters.status === 'pending') {
          statusQuery.approved = false
        }
      }

      const products = await ProductModel.find({
        ...query,
      })
        .sort({ _id: -1 })
        .limit(pageSize + 1)
        .populate({
          path: 'shop',
          populate: {
            path: 'basicInfo.place',
            populate: {
              path: 'county',
            },
          },
        })
        .exec()

      const hasNextPage = products?.length > pageSize
      const edges = hasNextPage ? products?.slice(0, -1) : products

      const endCursor = hasNextPage
        ? edges[edges.length - 1]._id.toHexString()
        : null

      const totalCount = await ProductModel.countDocuments(statusQuery)
      const pageInfo: PageInfo = {
        endCursor: endCursor || null || undefined,
        hasNextPage,
        totalCount,
      }

      return {
        products: edges.map((node: any) => node),
        pageInfo,
      }
    } catch (error) {
      console.error(error)
      throw new Error('failed to fetch products')
    }
  }

  async fetchAllBrandsForCategory(category: string): Promise<string[] | undefined> {
    try {
      const categoryRef = await CategoryModel.findOne({ name: category }).exec()
      if (!categoryRef) {
        throw new Error(`Category ${category} not found`)
      }

      /*  const ParentCategory = await ParentCategoryModel.findOne({
        name: categoryRef.ParentCategory,
      }).exec() */
      return []
    } catch (error) {
      console.error('Error fetching brands for category:', error)
      throw new Error('Failed to fetch brands for category')
    }
  }

  async fetchAllTypesForCategory(
    category: string,
  ): Promise<{ name: string; image: string }[] | undefined> {
    try {
      const categoriesRef = await CategoryModel.find({ name: category }).exec()
      return categoriesRef.map((i) => ({
        name: i?.type,
        image: i?.image,
      }))
    } catch (error) {
      console.error('Error fetching types for category:', error)
      throw new Error('Failed to fetch types for category')
    }
  }

  async fetchSpecificCategoryProducts(
    category: string,
    cursor?: string,
    filters?: CategoryProductsFiltersDTO,
    userId?: string,
  ): Promise<CategoryProductsResponse | null> {
    const pageSize = 20
    console.log(category)

    const match: any = { category, approved: true, live: true }

    if (cursor) {
      const objectIdCursor = new Types.ObjectId(cursor)
      match._id =
        filters?.sort === 'Oldest'
          ? { $gt: objectIdCursor }
          : { $lt: objectIdCursor }
    }

    if (filters?.query) {
      match.$text = { $search: filters.query }
    }

    const sortStage: any = {}
    switch (filters?.sort) {
      case 'Newest':
        sortStage._id = -1
        break
      case 'PriceHighest':
        sortStage['price.0'] = -1
        break
      case 'Oldest':
        sortStage._id = 1
        break
      case 'PriceLowest':
        sortStage['price.0'] = 1
        break
      default:
        sortStage._id = -1
    }

    const aggregationPipeline: PipelineStage[] = [
      { $match: match },
      {
        $facet: {
          products: [
            { $sort: sortStage },
            { $limit: pageSize + 1 },
            {
              $lookup: {
                from: 'shops',
                localField: 'shop',
                foreignField: '_id',
                as: 'shop',
              },
            },
            { $unwind: { path: '$shop', preserveNullAndEmptyArrays: true } },
            {
              $lookup: {
                from: 'users',
                localField: 'shop.owner',
                foreignField: '_id',
                as: 'owner',
              },
            },
            { $unwind: { path: '$owner', preserveNullAndEmptyArrays: true } },
            {
              $lookup: {
                from: 'places',
                localField: 'shop.basicInfo.place',
                foreignField: '_id',
                as: 'place',
              },
            },
            { $unwind: { path: '$place', preserveNullAndEmptyArrays: true } },
            {
              $lookup: {
                from: 'counties',
                localField: 'place.county',
                foreignField: '_id',
                as: 'county',
              },
            },
            { $unwind: { path: '$county', preserveNullAndEmptyArrays: true } },
            {
              $lookup: {
                from: 'reviews',
                localField: '_id',
                foreignField: 'product',
                as: 'reviews',
              },
            },
            {
              $addFields: {
                averageRating: { $avg: '$reviews.rating' },
                totalReviews: { $size: '$reviews' },
              },
            },
            ...(userId
              ? [
                  {
                    $lookup: {
                      from: 'favouriteproducts', //
                      let: { productId: '$_id' },
                      pipeline: [
                        {
                          $match: {
                            $expr: {
                              $and: [
                                { $eq: ['$product', '$$productId'] },
                                { $eq: ['$user', new Types.ObjectId(userId)] },
                              ],
                            },
                          },
                        },
                        { $limit: 1 },
                      ],
                      as: 'favStatus',
                    },
                  },
                  {
                    $addFields: {
                      isAddedToFav: { $gt: [{ $size: '$favStatus' }, 0] },
                    },
                  },
                  {
                    $project: {
                      favStatus: 0, // Remove the array as it's no longer needed
                    },
                  },
                ]
              : [{ $addFields: { isAddedToFav: false } }]),
            {
              $project: {
                _id: 1,
                id: '$_id',
                images: 1,
                category: 1,
                currency: 1,
                video: 1,
                description: 1,
                price: 1,
                slug: 1,
                type: 1,
                brand: 1,
                title: 1,
                attributes: 1,
                isAddedToFav: 1,
                averageRating: { $ifNull: ['$averageRating', null] },
                totalReviews: { $ifNull: ['$totalReviews', 0] },
                shop: {
                  id: '$shop._id',
                  owner: 1,
                  basicInfo: {
                    shopName: 1,
                    placeName: '$place.name',
                    countyName: '$county.name',
                  },
                },
              },
            },
          ],
          totalCount: [{ $count: 'totalCount' }],
          totalTypesCounts: [
            {
              $group: {
                _id: '$type', // Group by the 'type' field
                count: { $sum: 1 }, // Count documents in each group
                images: { $push: '$image' }, // Collect all 'image' values into an array
              },
            },
            {
              $sort: { count: -1 }, // Sort by 'count' in descending order
            },
            {
              $project: {
                name: '$_id', // Rename '_id' to 'name'
                image: '$images', // Include the 'images' array
                count: 1, // Include the 'count' field
                _id: 0, // Exclude the '_id' field
              },
            },
          ],
        },
      },
    ]

    const [result] = await ProductModel.aggregate(aggregationPipeline)

    const { products, totalCount, totalTypesCounts } = result

    const allTypesWithCounts = await this.fetchAllTypesForCategory(category)

    const countMap = Object.fromEntries(
      totalTypesCounts.map(({ name, count }: Partial<Filter>) => [name, count]),
    )

    const allTypesWithCountsMapped: Filter[] = (allTypesWithCounts ?? [])
      .map((type) => ({
        name: type.name,
        count: countMap[type.name] || 0, // Use count from first array or default to 0
        image: type.image,
      }))
      .sort((a, b) => b.count - a.count)

    const totalCountValue = totalCount.length > 0 ? totalCount[0].totalCount : 0
    const hasNextPage = products.length > pageSize
    const edges = hasNextPage ? products.slice(0, -1) : products
    const endCursor = hasNextPage ? edges[edges.length - 1]._id.toHexString() : null

    const pageInfo: PageInfo = {
      endCursor: endCursor || null,
      hasNextPage,
      totalCount: totalCountValue,
    }

    return {
      products: edges.map((node: any) => {
        let percentageDiscount = null
        if (node?.price?.length > 1 && node?.price[0] < node?.price[1]) {
          percentageDiscount = Math.round(
            (1 - node?.price[0] / node?.price[1]) * 100,
          )
        }

        return {
          ...node,
          percentageDiscount,
        }
      }),
      types: allTypesWithCountsMapped ?? [],
      pageInfo,
    }
  }

  async updateProduct(payload: UpdateProductPayload): Promise<Product> {
    try {
      // Fetch the current product
      const existingProduct = await ProductModel.findById(payload.productId)
      if (!existingProduct) {
        throw new Error('Product not found')
      }

      // Check if the price has changed
      const currentPrice = existingProduct.price?.[0]
      const isPriceChanged = currentPrice !== payload.price

      // Construct update fields
      const updateFields: Record<string, any> = {
        inStock: payload.inStock,
        live: payload.live,
        featured: payload.featured,
        title: payload.title,
        images: payload.images,
        video: payload.video,
        description: payload.description,
        negotiable: payload.negotiable,
      }

      let result

      // Only update price if it has changed
      if (isPriceChanged) {
        result = (await ProductModel.findOneAndUpdate(
          { _id: payload.productId },
          {
            $set: updateFields,
            $push: {
              price: {
                $each: [payload.price],
                $position: 0,
              },
            },
          },

          { new: true },
        )) as unknown as Product
      } else {
        result = (await ProductModel.findOneAndUpdate(
          { _id: payload.productId },
          {
            $set: updateFields,
          },

          { new: true },
        )) as unknown as Product
      }

      return result
    } catch (error) {
      console.error(error)
      throw new Error('Failed to update product')
    }
  }

  async deleteProduct(productId: string): Promise<Product> {
    let session: ClientSession | undefined

    try {
      session = await startSession()
      session.startTransaction()

      // Step 1: Delete all favourites associated with the product
      await FavouriteProductModel.deleteMany({ product: productId }).session(session)

      // Step 2: Delete the product itself
      const result = (await ProductModel.findByIdAndDelete(productId, {
        session,
      })) as unknown as Product

      if (!result) {
        throw new Error('Product not found')
      }

      // Step 3: Commit transaction
      await session.commitTransaction()
      return result
    } catch (error) {
      if (session) {
        await session.abortTransaction()
      }
      console.error(error)
      throw new Error('Failed to delete product and associated data')
    } finally {
      if (session) {
        session.endSession()
      }
    }
  }

  async deleteHomeAdProduct(adId: string): Promise<HomeAdProductWithActiveFlag> {
    try {
      // Find and delete the product by ID
      const result = await HomeAdProductModel.findByIdAndDelete(adId).populate({
        path: 'product',
        select:
          'slug price _id id approved type inStock category title images video description id',
      })

      // Ensure that the result is properly cast to the expected type
      if (!result) {
        throw handleErrorResponse(400, 'Home ad product not found')
      }

      return result as unknown as HomeAdProductWithActiveFlag
    } catch (error) {
      console.error(error)
      throw new Error('Failed to delete product')
    }
  }

  async toggleProductStock(productId: string): Promise<Product> {
    try {
      // Find the product by ID to retrieve its current stock status
      const product = (await ProductModel.findById(productId)) as unknown as Product

      if (!product) {
        throw new Error('Product not found')
      }

      // Toggle the inStock status
      const newStockStatus = !product.inStock

      // Update the product with the new stock status
      const updatedProduct = (await ProductModel.findOneAndUpdate(
        { _id: productId },
        { inStock: newStockStatus },
        { new: true },
      )) as unknown as Product

      return updatedProduct
    } catch (error) {
      console.error(error)
      throw new Error('Failed to toggle product stock')
    }
  }

  async deleteParentCategory(id: string): Promise<ParentCategory> {
    try {
      // Find the product by ID to retrieve its current stock status
      const category = (await ParentCategoryModel.findById(
        id,
      )) as unknown as ParentCategory

      if (!category) {
        throw new Error('Category not found')
      }

      const deletedCategory = (await ParentCategoryModel.findByIdAndDelete(
        id,
      )) as unknown as ParentCategory

      return {
        ...deletedCategory,
        id: deletedCategory?.id,
      }
    } catch (error) {
      console.error(error)
      throw new Error('Failed to delete the main category')
    }
  }

  async deleteCategory(id: string): Promise<Category> {
    try {
      // Find the product by ID to retrieve its current stock status
      const category = (await CategoryModel.findById(id)) as unknown as Category

      if (!category) {
        throw new Error('Category not found')
      }

      const deletedCategory = (await CategoryModel.findByIdAndDelete(
        id,
      )) as unknown as Category

      return {
        ...deletedCategory,
        id: deletedCategory?.id,
      }
    } catch (error) {
      console.error(error)
      throw new Error('Failed to delete the main category')
    }
  }
  async updateCategoryFields(payload: CategoryDTO): Promise<Category> {
    try {
      // Find the category to ensure it exists
      const category = (await CategoryModel.findById(payload.categoryId)) as Category

      if (!category) {
        throw new Error('Category not found')
      }

      // Check if the attribute already exists
      const attributeExists = category.attributes?.find(
        (attr) => attr.name === payload.name,
      )

      if (attributeExists) {
        // If the attribute exists, update the valueType and replace the options array
        const updatedCategory = await CategoryModel.findOneAndUpdate(
          {
            _id: payload.categoryId,
            'attributes.name': payload.name,
          },
          {
            ...(payload.valueType && {
              'attributes.$.valueType': payload.valueType,
            }),
            ...(payload.options && {
              'attributes.$.options': payload.options, // Replaces the options array
            }),
          },
          { new: true },
        )

        return updatedCategory as Category
      } else {
        // If the attribute does not exist, create a new attribute and push it to the array
        const newAttribute = {
          name: payload.name,
          valueType: payload.valueType,
          options: payload.options || [],
        }

        const updatedCategory = await CategoryModel.findOneAndUpdate(
          { _id: payload.categoryId },
          { $push: { attributes: newAttribute } },
          { new: true },
        )

        return updatedCategory as Category
      }
    } catch (error) {
      console.error(error)
      throw new Error('Failed to update category')
    }
  }

  async getCategoryFields(
    categoryId: string,
    userRoles: role[] | undefined,
  ): Promise<CategoryFields[]> {
    try {
      // Find the category by ID
      const category = await CategoryModel.findById(categoryId).exec()

      if (!category) {
        throw new Error('Category not found')
      }

      // Determine if user is an admin
      const isAdmin = userRoles?.includes(role.ADMIN)

      // Map the attributes to CategoryFields format
      const fields: CategoryFields[] = (category.attributes || [])
        .filter((attr) => isAdmin || attr.live) // If admin, include all; otherwise, only live attributes
        .map((attr) => ({
          name: attr.name || '',
          valueType: attr.valueType,
          options: attr.options || null,
          live: attr.live,
        }))

      return fields
    } catch (error) {
      console.error('Failed to get category fields:', error)
      throw new Error('Failed to get category fields')
    }
  }

  async deleteCategoryFields(name: string, categoryId: string): Promise<string> {
    try {
      const updateResult = await CategoryModel.updateOne(
        { _id: categoryId },
        { $pull: { attributes: { name } } },
      )

      if (updateResult.modifiedCount === 0) {
        return `No attribute with the name "${name}" found in category with ID: ${categoryId}, or no category found.`
      }

      return `Successfully removed attributes with the name "${name}" from the category.`
    } catch (error) {
      console.error('Error removing attribute:', error)
      throw new Error('An error occurred while deleting the specified attribute.')
    }
  }

  async toggleCategoryFieldLive(name: string, categoryId: string): Promise<string> {
    try {
      // Find the category by its ID and ensure it contains attributes
      const category = await CategoryModel.findById(categoryId)
      if (!category) {
        throw new Error(`Category with ID "${categoryId}" not found.`)
      }

      // Find the attribute by name within the category's attributes array
      const attribute = category.attributes?.find((attr) => attr.name === name)
      if (!attribute) {
        throw new Error(`Attribute "${name}" not found in the specified category.`)
      }

      // Toggle the live status of the attribute
      attribute.live = !attribute.live

      // Save the updated category
      await category.save()

      return `Successfully toggled live for: "${name}" in the category.`
    } catch (error) {
      console.error('Error toggling live:', error)
      throw new Error(
        'An error occurred while toggling live for the specified attribute.',
      )
    }
  }

  async getCategoryFieldsByName(
    name: string,
    categoryId: string,
  ): Promise<CategoryFields> {
    try {
      // Find the category by ID
      const category = await CategoryModel.findById(categoryId).exec()
      if (!category) {
        throw new Error(`Category with ID "${categoryId}" not found.`)
      }

      // Find the attribute by name within the category's attributes array
      const attribute = category.attributes?.find(
        (attr) => attr.name === name && attr.live,
      )

      if (!attribute) {
        throw new Error(
          `Attribute with name "${name}" not found in the specified category.`,
        )
      }

      // Map the found attribute to the CategoryFields format
      const field: CategoryFields = {
        name: attribute.name || '',
        live: attribute.live,
        valueType: attribute.valueType,
        options: attribute.options || null,
      }

      return field
    } catch (error) {
      console.error('Failed to get category field by name:', error)
      throw new Error('Failed to get category field for the specified name.')
    }
  }

  async getSpecificTypeProducts(
    type: string,
    cursor?: string,
    filters?: ProductsTypeFiltersDTO,
    userId?: string,
  ): Promise<TypeProductsResponse | null> {
    const pageSize = 20
    const match: any = {
      type,
      approved: true,
      live: true,
    }
    const matchCount: any = { type, approved: true, live: true }

    if (cursor) {
      const objectIdCursor = new Types.ObjectId(cursor)
      match._id =
        filters?.sort === 'Oldest'
          ? { $gt: objectIdCursor }
          : { $lt: objectIdCursor }
    }

    const shopFilters: any[] = []

    if (filters?.verified) {
      const shopQuery = { verified: filters.verified === 'verified' }
      const shops = await ShopModel.find(shopQuery).select('_id')
      shopFilters.push({ shop: { $in: shops.map((shop) => shop._id) } })
    }

    if (filters?.region) {
      const places = await PlaceModel.find({ name: filters.region }).select('_id')
      const shops = await ShopModel.find({
        'basicInfo.place': { $in: places.map((place) => place._id) },
      }).select('_id')
      shopFilters.push({ shop: { $in: shops.map((shop) => shop._id) } })
    }

    if (shopFilters.length) {
      match.$and = [...(match.$and || []), ...shopFilters]
    }

    if (filters?.attributes?.length) {
      match.$and = filters.attributes.map(({ key, value }) =>
        Array.isArray(value)
          ? { [`attributes.${key}`]: { $in: value } }
          : { [`attributes.${key}`]: value },
      )
    }

    if (filters?.query) {
      match.$text = { $search: filters.query }
    }

    if (filters?.price?.length === 2) {
      const [minPrice, maxPrice] = filters.price
      const priceCond: any = {}
      if (minPrice) priceCond.$gte = minPrice
      if (maxPrice) priceCond.$lte = maxPrice
      if (Object.keys(priceCond).length) match['price.0'] = priceCond
    }

    const sortStage: any = {}
    switch (filters?.sort) {
      case 'Newest':
        sortStage._id = -1
        break
      case 'PriceHighest':
        sortStage['price.0'] = -1
        break
      case 'Oldest':
        sortStage._id = 1
        break
      case 'PriceLowest':
        sortStage['price.0'] = 1
        break
      default:
        sortStage._id = -1
    }

    const optimizedPipeline: PipelineStage[] = [
      { $match: matchCount },

      {
        $lookup: {
          from: 'shops',
          localField: 'shop',
          foreignField: '_id',
          as: 'shop',
        },
      },
      { $unwind: { path: '$shop', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'places',
          localField: 'shop.basicInfo.place',
          foreignField: '_id',
          as: 'place',
        },
      },
      { $unwind: { path: '$place', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'counties',
          localField: 'place.county',
          foreignField: '_id',
          as: 'county',
        },
      },
      { $unwind: { path: '$county', preserveNullAndEmptyArrays: true } },
      {
        $facet: {
          totalPlacesCounts: [
            {
              $group: {
                _id: {
                  countyId: { $toString: '$county._id' },
                  countyName: '$county.name',
                  placeId: '$place._id',
                  placeName: '$place.name',
                  placePopular: '$place.popular',
                },

                countyCount: {
                  $sum: { $cond: [{ $ifNull: ['$shop', false] }, 1, 0] },
                },
              },
            },
            { $sort: { countyCount: -1 } },
            {
              $group: {
                _id: '$_id.countyName',
                countyId: { $first: '$_id.countyId' },
                countyCount: { $sum: '$countyCount' },
                places: {
                  $push: {
                    id: '$_id.placeId',
                    name: '$_id.placeName',
                    count: '$countyCount',
                    popular: '$_id.placePopular',
                  },
                },
              },
            },
            {
              $project: {
                _id: 0,
                countyName: '$_id',
                countyId: 1,
                countyCount: 1,
                places: 1,
              },
            },
          ],
          verifiedCounts: [
            {
              $group: {
                _id: null,
                verified: {
                  $sum: { $cond: [{ $eq: ['$shop.verified', true] }, 1, 0] },
                },
                not_verified: {
                  $sum: {
                    $cond: [
                      {
                        $or: [
                          { $eq: ['$shop.verified', false] },
                          { $eq: ['$shop', null] },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
                all: { $sum: 1 },
              },
            },
            {
              $project: {
                _id: 0,
                verified: { $ifNull: ['$verified', 0] },
                not_verified: { $ifNull: ['$not_verified', 0] },
                all: { $ifNull: ['$all', 0] },
              },
            },
          ],
        },
      },
    ]
    const [
      { totalPlacesCounts: placesResults, verifiedCounts: verifiedCountsResults },
    ] = await ProductModel.aggregate(optimizedPipeline)

    const aggregationPipeline: PipelineStage[] = [
      { $match: match },
      {
        $facet: {
          products: [
            { $sort: sortStage },
            { $limit: pageSize + 1 },
            {
              $lookup: {
                from: 'shops',
                localField: 'shop',
                foreignField: '_id',
                as: 'shop',
              },
            },
            { $unwind: { path: '$shop', preserveNullAndEmptyArrays: true } },
            {
              $lookup: {
                from: 'users',
                localField: 'shop.owner',
                foreignField: '_id',
                as: 'owner',
              },
            },
            { $unwind: { path: '$owner', preserveNullAndEmptyArrays: true } },
            {
              $lookup: {
                from: 'places',
                localField: 'shop.basicInfo.place',
                foreignField: '_id',
                as: 'place',
              },
            },
            { $unwind: { path: '$place', preserveNullAndEmptyArrays: true } },
            {
              $lookup: {
                from: 'counties',
                localField: 'place.county',
                foreignField: '_id',
                as: 'county',
              },
            },
            { $unwind: { path: '$county', preserveNullAndEmptyArrays: true } },
            {
              $lookup: {
                from: 'reviews',
                localField: '_id',
                foreignField: 'product',
                as: 'reviews',
              },
            },
            {
              $addFields: {
                averageRating: { $avg: '$reviews.rating' },
                totalReviews: { $size: '$reviews' },
              },
            },
            ...(userId
              ? [
                  {
                    $lookup: {
                      from: 'favouriteproducts', //
                      let: { productId: '$_id' },
                      pipeline: [
                        {
                          $match: {
                            $expr: {
                              $and: [
                                { $eq: ['$product', '$$productId'] },
                                { $eq: ['$user', new Types.ObjectId(userId)] },
                              ],
                            },
                          },
                        },
                        { $limit: 1 },
                      ],
                      as: 'favStatus',
                    },
                  },
                  {
                    $addFields: {
                      isAddedToFav: { $gt: [{ $size: '$favStatus' }, 0] },
                    },
                  },
                  {
                    $project: {
                      favStatus: 0,
                    },
                  },
                ]
              : [{ $addFields: { isAddedToFav: false } }]),
            {
              $project: {
                _id: 1,
                id: '$_id',
                images: 1,
                category: 1,
                currency: 1,
                video: 1,
                description: 1,
                price: 1,
                slug: 1,
                type: 1,
                brand: 1,
                title: 1,
                attributes: 1,
                isAddedToFav: 1,
                averageRating: { $ifNull: ['$averageRating', null] },
                totalReviews: { $ifNull: ['$totalReviews', 0] },
                shop: {
                  id: '$shop._id',
                  owner: 1,
                  basicInfo: {
                    shopName: 1,
                    placeName: '$place.name',
                    countyName: '$county.name',
                  },
                },
              },
            },
          ],
          totalCount: [{ $count: 'totalCount' }],

          attributes: [
            { $project: { attributes: 1 } },
            { $project: { attrs: { $objectToArray: '$attributes' } } },
            { $unwind: { path: '$attrs', preserveNullAndEmptyArrays: true } },
            {
              $group: {
                _id: { key: '$attrs.k', value: '$attrs.v' },
                count: { $sum: 1 },
              },
            },
            {
              $group: {
                _id: '$_id.key',
                values: { $push: { name: '$_id.value', count: '$count' } },
              },
            },
            { $project: { _id: 0, name: '$_id', values: 1 } },
          ],
        },
      },
    ]

    const [result] = await ProductModel.aggregate(aggregationPipeline)

    const { products, totalCount, attributes } = result

    const totalCountValue = totalCount.length > 0 ? totalCount[0].totalCount : 0
    const hasNextPage = products.length > pageSize
    const edges = hasNextPage ? products.slice(0, -1) : products
    const endCursor = hasNextPage ? edges[edges.length - 1]._id.toHexString() : null

    const pageInfo: PageInfo = {
      endCursor: endCursor || null,
      hasNextPage,
      totalCount: totalCountValue,
    }

    const allCounties = getCachedCounties()

    const allCountyResults = [
      ...allCounties
        .filter(
          (county) =>
            !placesResults.some((c: any) => c.countyId === county._id.toString()),
        )
        .map((county) => ({
          id: county._id.toString(),
          countyName: county.name,
          countyCount: 0,
          places: [],
        })),
    ]

    const formattedFilterResponse: Record<string, any[]> = {}
    attributes?.forEach((attr: { name: string | number; values: any[] }) => {
      formattedFilterResponse[attr.name] = attr.values
    })

    const calculateDiscount = (price: number[]) =>
      price?.length > 1 && price[0] < price[1]
        ? Math.round((1 - price[0] / price[1]) * 100)
        : null

    return {
      products: edges.map((node: any) => {
        return {
          ...node,
          percentageDiscount: calculateDiscount(node?.price),
        }
      }),

      pageInfo: {
        ...pageInfo,
        filterResponse: formattedFilterResponse,
      },

      countyPlaceCounts: [...placesResults, ...allCountyResults],
      verfiedCounts: verifiedCountsResults[0],
    }
  }

  async viewProduct(productId: string, _viewerId?: string): Promise<string> {
    try {
      await ProductModel.findByIdAndUpdate(
        {
          _id: productId,
        },
        { $inc: { views: 1 } },
      )

      return 'View recorded:'
    } catch (error) {
      console.error('Error in viewProduct:', error)
      throw new Error('Failed to record product view')
    }
  }

  async flagProduct(
    productId: string,
    userId: string,
    reason: string,
    message?: string,
  ): Promise<string> {
    if (!Types.ObjectId.isValid(productId) || !Types.ObjectId.isValid(userId)) {
      throw new Error('Invalid product or user ID')
    }

    const product = await ProductFlagModel.findById(productId)
    if (!product) {
      throw new Error('Product not found')
    }

    const alreadyFlagged = await ProductFlagModel.findOne({
      product: productId,
      user: userId,
    })
    if (alreadyFlagged) {
      throw new Error('You have already flagged this product')
    }

    await ProductFlagModel.create({
      product: productId,
      user: userId,
      reason,
      message,
      flaggedAt: new Date(),
    })

    return 'Product flagged successfully'
  }

  async getProductViews(
    productId: string,
    filter?: ProductViewFilter,
  ): Promise<ProductViewResponse> {
    if (!Types.ObjectId.isValid(productId)) {
      throw new Error('Invalid product ID')
    }

    const objectId = new Types.ObjectId(productId)

    let dateFilter: any = {}

    if (filter) {
      switch (filter) {
        case ProductViewFilter.ONE_DAY:
          dateFilter = { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
          break
        case ProductViewFilter.SEVEN_DAYS:
          dateFilter = { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
          break
        case ProductViewFilter.ONE_MONTH:
          const oneMonthAgo = new Date()
          oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1)
          dateFilter = { $gte: oneMonthAgo }
          break
      }
    }

    const matchStage: any = { product: objectId }
    if (filter) matchStage.viewedAt = dateFilter

    const result = await ProductViewModel.aggregate([
      { $match: matchStage },
      { $sort: { viewedAt: -1 } },
      {
        $lookup: {
          from: 'products',
          localField: 'product',
          foreignField: '_id',
          as: 'productInfo',
        },
      },
      { $unwind: '$productInfo' },
      {
        $group: {
          _id: '$product',
          product: { $first: '$productInfo' },
          views: {
            $push: {
              viewedAt: '$viewedAt',
              viewerId: '$viewerId',
            },
          },
          viewsCount: { $sum: 1 },
        },
      },
    ])

    if (!result.length) {
      throw new Error('No views found for this product')
    }

    const { product, views, viewsCount } = result[0]

    return { product, views, viewsCount }
  }
}
