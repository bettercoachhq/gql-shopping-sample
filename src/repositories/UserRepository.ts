import type { DocumentType } from '@typegoose/typegoose'
import argon2 from 'argon2'
import { GraphQLError } from 'graphql'
import { startSession } from 'mongoose'
import { Types } from 'mongoose'
import type { ClientSession } from 'mongoose'
import { Service } from 'typedi'
import type { Follower } from '../domain/users/Followers'
import type {
  FollowersPageInfo,
  Shop,
  // ShopFollowersResponse,
  //ShopListResponse,
  ShopsPageInfo,
} from '../domain/users/Shop'
import type { ThemeListResponse } from '../domain/users/Theme'
import type {
  CreateUserPayload,
  User,
  UsersListResponse,
} from '../domain/users/User'
import type {
  CreateAdminPayload,
  ShopBasicInfoPayload,
  ShopContactsInfoPayload,
  ShopFilters,
  UserUpdatePayload,
} from '../domain/users/dto'
import { InquiryModel } from '../entities/Order'
import { PostModel } from '../entities/Post'
import {
  FavouriteProductModel,
  HomeAdProductModel,
  ProductModel,
} from '../entities/Product'
import ReviewModel from '../entities/Review'
import { FollowerModel, ShopModel } from '../entities/Shop'
import ThemeModel from '../entities/Theme'
import UserModel, { AdminModel } from '../entities/User'
import {
  type PaginationOptions,
  ShopOnboardingStatus,
  type role,
} from '../types/enums'
import type { UniqueUserFilter } from '../types/filters'
import paginate from '../utils/Apifeatures'
import { handleErrorResponse } from '../utils/graphql'
import { compareOnboardingStatus, slugify } from '../utils/helpers'

@Service()
export class UserRepository {
  async getUsers(): Promise<UsersListResponse> {
    try {
      const result = await UserModel.find()

      return {
        usersList: [],
        pageInfo: {
          hasNextPage: false,
          totalCount: result.length,
        },
      }
    } catch (error) {
      console.error('Error querying MongoDB:', error)
      // Return an appropriate value, such as an empty array, in case of an error
      return {
        usersList: [],
        pageInfo: {
          hasNextPage: false,
          totalCount: 0,
        },
      }
    }
  }

  async getUser(id: string): Promise<User> {
    try {
      const result = await UserModel.findById({
        _id: id,
      })
        .populate({
          path: 'place',
          populate: {
            path: 'county',
          },
        })
        .exec()

      return result as unknown as User
    } catch (_error) {
      throw new Error('Server error')
    }
  }

  async updateUser(payload: UserUpdatePayload): Promise<User> {
    try {
      const user = await UserModel.findByIdAndUpdate(payload.id, payload, {
        new: true,
      }).exec()

      if (!user) {
        throw new Error('User not found')
      }

      return user as unknown as User
    } catch (error) {
      console.error('Error updating user:', error)
      throw new Error('Failed to update the user')
    }
  }

  async createAdmin(payload: CreateAdminPayload): Promise<User> {
    try {
      const createUserRes = await AdminModel.create({
        displayName: payload.displayName,
        email: payload.email,
        password: payload.password,
        roles: payload.roles as role[],
      })

      return createUserRes as unknown as User
    } catch (e: any) {
      console.log('ERROR: ', e)

      throw handleErrorResponse(
        500,
        `Something went wrong while creating a user: ${e.message}`,
      )
    }
  }

  async findExistingAdmin(email: string): Promise<User | null> {
    try {
      const existingUserRes = await AdminModel.findOne({
        email,
      })

      if (existingUserRes != null) {
        return existingUserRes as unknown as User
      }
    } catch (e: any) {
      throw handleErrorResponse(500, e)
    }

    return null
  }

  async createUser(payload: CreateUserPayload): Promise<User> {
    try {
      // Utility function to generate display name from email
      const generateDisplayName = (email: string): string => {
        const emailNamePart = email.split('@')[0]
        return emailNamePart
      }

      // Generate display name if not provided
      const displayName =
        payload.displayName || generateDisplayName(payload?.email as string)

      const createUserRes = await UserModel.create({
        displayName: displayName,
        image: payload.image,
        email: payload.email,
        password: payload.password,
        roles: payload.roles,
        provider: payload.provider,
      })

      if (payload.isShop) {
        await ShopModel.create({
          owner: createUserRes.id,
        })
      }

      // Ensure that the createdShop is a DocumentType of Shop
      // A user can have multiple shops// just a switch
      return createUserRes as unknown as User
    } catch (e) {
      console.log(e)
      throw handleErrorResponse(500, 'Something went wrong while creating you')
    }
  }

  async userLogin(email: string, password: string) {
    try {
      const user = await UserModel.findOne({
        email,
      })

      if (!user) {
        throw handleErrorResponse(404, 'user not found')
      }

      /*    if (user?.provider === 'google') {
        throw handleErrorResponse(
          400,
          'It appears you registered with Google. Please log in using Google.',
        )
      } */

      if (!(await argon2.verify(user?.password ?? '', password))) {
        throw handleErrorResponse(400, 'invalid email or password')
      }

      console.log(user)

      return user as unknown as User
    } catch (e) {
      if (e instanceof GraphQLError) {
        throw e
      }
      console.log(e)

      throw handleErrorResponse(500, 'Something went wrong while logging you in')
    }
  }

  async findExistingUser(filter: UniqueUserFilter): Promise<User | null> {
    try {
      const existingUserRes = await UserModel.findOne({
        email: filter.email !== null ? filter.email : undefined,
      })

      if (existingUserRes != null) {
        return existingUserRes as unknown as User
      }
    } catch (_e) {
      throw handleErrorResponse(500, 'Server error')
    }

    return null
  }

  async findExistingShop({
    id,
    slug,
  }: {
    id: string
    slug?: string
  }): Promise<Shop | null> {
    try {
      console.log(id, 'user i of shop')
      let existingShopRes: Shop | null

      const populateOptions = [
        {
          path: 'basicInfo.place',
          populate: {
            path: 'county',
          },
        },
        {
          path: 'owner',
          populate: {
            path: 'lastOnline',
          },
        },
      ]

      if (slug) {
        existingShopRes = (await ShopModel.findOne({ slug })
          .populate(populateOptions)
          .exec()) as Shop | null

        console.log(existingShopRes)
      } else {
        existingShopRes = (await ShopModel.findOne({ owner: id })
          .populate(populateOptions)
          .exec()) as Shop | null
      }

      if (!existingShopRes) {
        return null // Return null if shop not found
      }

      const owner = existingShopRes?.owner as unknown as User
      const ownerOnlineStatus = owner?.lastOnline
      const userId = owner?._id

      const followersCount: number = await FollowerModel.countDocuments({
        shop: existingShopRes._id,
      })

      const inquiriesCount: number = await InquiryModel.countDocuments({
        shop: existingShopRes._id,
      })

      return {
        id: existingShopRes.id,
        basicInfo: existingShopRes?.basicInfo,
        reason: existingShopRes.reason,
        followersCount: followersCount || 0,
        inquiriesCount: inquiriesCount || 0,
        slug: existingShopRes.slug,
        theme: existingShopRes.theme,
        socials: existingShopRes.socials,
        reviewed: existingShopRes.reviewed,
        verified: existingShopRes.verified,
        live: existingShopRes.live,
        onboardingStatus: existingShopRes.onboardingStatus,
        lastOnline: ownerOnlineStatus,
        userId,
        views: existingShopRes.views,
      } as Shop
    } catch (_e) {
      throw handleErrorResponse(500, 'Server error')
    }
  }

  async getShopById(shopId: string): Promise<Shop | null> {
    try {
      const existingShopRes = (await ShopModel.findOne({ _id: shopId }).populate({
        path: 'basicInfo.place',
        populate: {
          path: 'county',
        },
      })) as Shop | null

      console.log(existingShopRes)

      if (!existingShopRes) {
        return null // Return null if shop not found
      }

      const followersCount: number = await FollowerModel.countDocuments({
        shop: existingShopRes._id,
      })

      const inquiriesCount: number = await InquiryModel.countDocuments({
        shop: existingShopRes._id,
      })

      return {
        id: existingShopRes.id,
        basicInfo: existingShopRes?.basicInfo,
        reason: existingShopRes.reason,
        followersCount: followersCount || 0,
        inquiriesCount: inquiriesCount || 0,
        slug: existingShopRes.slug,
        theme: existingShopRes.theme,
        socials: existingShopRes.socials,
        reviewed: existingShopRes.reviewed,
        verified: existingShopRes.verified,
        live: existingShopRes.live,
        onboardingStatus: existingShopRes.onboardingStatus,
        views: existingShopRes?.views,
      } as Shop
    } catch (_e) {
      throw handleErrorResponse(500, 'Server error')
    }
  }

  async createUserShop(userId: string): Promise<Shop | null> {
    try {
      const createdShop = await ShopModel.create({
        owner: userId,
      })
      // Ensure that the createdShop is a DocumentType of Shop
      // A user can have multiple shops// just a switch
      const shop: DocumentType<Shop> | null = await createdShop.populate({
        path: 'owner',
        select: 'id displayName',
      })
      return shop || null
    } catch (error) {
      console.error(error)
      return null
    }
  }

  async updateShopReason(
    shopId: string,
    reason: string,
    onboardingStatus: ShopOnboardingStatus,
    userId: string,
  ): Promise<Shop | null> {
    try {
      let shop: Shop | null = null

      if (!shopId || shopId.length < 4) {
        console.log('Creating a new shop')
        shop = (await ShopModel.create({
          owner: userId,
        })) as unknown as Shop

        // Assign the newly created shop's ID to shopId
        shopId = shop.id
      } else {
        // Fetch the current shop details
        shop = await ShopModel.findById(shopId)
        if (!shop) {
          throw new Error(`Shop with id ${shopId} not found`)
        }
      }

      const currentStatus = onboardingStatus ?? shop.onboardingStatus
      const targetStatus = ShopOnboardingStatus.WaitingBasicInfoSetup
      const updateOnboardingStatus =
        compareOnboardingStatus(currentStatus, targetStatus) === 'below'

      const updateObj: Record<string, any> = { reason }
      if (updateOnboardingStatus) {
        updateObj.onboardingStatus = targetStatus
      }

      const options = { new: true }

      const updatedShop: DocumentType<Shop> | null =
        await ShopModel.findOneAndUpdate({ _id: shopId }, updateObj, options)

      return updatedShop
    } catch (error) {
      console.error(error)
      return null
    }
  }

  async updateShopBasicInfo(
    shopId: string,
    basicInfoPayload: ShopBasicInfoPayload,
  ): Promise<Shop | null> {
    try {
      const shop = await ShopModel.findById(shopId)

      const slugText = await slugify(basicInfoPayload.shopName)

      /*  const existingShopWithSameName = await ShopModel.findOne({
        slug: slugText,
      }) */

      if (!shop) {
        throw handleErrorResponse(404, 'Shop not found')
      }

      /*       if (existingShopWithSameName) {
        throw handleErrorResponse(404, 'Shop with the same name already exists!')
      }
 */
      const currentStatus = shop.onboardingStatus as ShopOnboardingStatus
      const targetStatus = ShopOnboardingStatus.WaitingSocialLinks

      const updateOnboardingStatus =
        compareOnboardingStatus(currentStatus, targetStatus) === 'below'
      const updateObj: Record<string, any> = {
        basicInfo: basicInfoPayload,
        slug: slugText,
      }
      if (updateOnboardingStatus) {
        updateObj.onboardingStatus = targetStatus
      }
      const options = { new: true }
      const updatedShop = (await ShopModel.findOneAndUpdate(
        { _id: shopId },
        updateObj,
        options,
      ).populate({
        path: 'basicInfo.place',
        populate: {
          path: 'county',
        },
      })) as Shop | null

      return updatedShop
    } catch (error) {
      console.error(error)
      return null
    }
  }

  async updateShopThemeInfo(shopId: string, theme: string): Promise<Shop | null> {
    try {
      const shop = await ShopModel.findById(shopId)
      if (!shop) {
        throw handleErrorResponse(404, 'Shop not found')
      }

      const currentStatus = shop.onboardingStatus as ShopOnboardingStatus
      const targetStatus = ShopOnboardingStatus.WaitingSocialLinks

      const updateOnboardingStatus =
        compareOnboardingStatus(currentStatus, targetStatus) === 'below'
      const updateObj: Record<string, any> = {
        theme,
      }
      if (updateOnboardingStatus) {
        updateObj.onboardingStatus = targetStatus
      }
      const options = { new: true }
      const updatedShop: DocumentType<Shop> | null =
        await ShopModel.findOneAndUpdate({ _id: shopId }, updateObj, options)

      return updatedShop
    } catch (error) {
      console.error(error)
      return null
    }
  }

  async updateShopSocials(
    shopId: string,
    payload: ShopContactsInfoPayload,
  ): Promise<Shop | null> {
    try {
      const shop = await ShopModel.findById(shopId)
      if (!shop) {
        throw handleErrorResponse(404, 'Shop not found')
      }

      const currentStatus = shop.onboardingStatus as ShopOnboardingStatus
      const targetStatus = ShopOnboardingStatus.WaitingShopLaunch

      const updateOnboardingStatus =
        compareOnboardingStatus(currentStatus, targetStatus) === 'below'
      const updateObj: Record<string, any> = {
        socials: payload,
      }
      if (updateOnboardingStatus) {
        updateObj.onboardingStatus = targetStatus
      }
      const options = { new: true }
      const updatedShop: DocumentType<Shop> | null =
        await ShopModel.findOneAndUpdate({ _id: shopId }, updateObj, options)

      return updatedShop
    } catch (error) {
      console.error(error)
      return null
    }
  }

  async launchShop(shopId: string): Promise<Shop | null> {
    try {
      const shop = await ShopModel.findById(shopId)
      if (!shop) {
        throw handleErrorResponse(404, 'Shop not found')
      }
      /*     if (shop.onboardingStatus !== ShopOnboardingStatus.WaitingShopLaunch) {
        throw handleErrorResponse(404, 'Onboarding status not completed')
      } */

      const options = { new: true }
      const updatedShop: DocumentType<Shop> | null =
        await ShopModel.findOneAndUpdate(
          { _id: shopId },
          {
            live: true,
            onboardingStatus: ShopOnboardingStatus.Done,
          },
          options,
        )
      return updatedShop
    } catch (error) {
      console.error(error)
      return null
    }
  }

  async reviewShop(shopId: string): Promise<Shop | null> {
    try {
      const shop = (await ShopModel.findById(shopId)) as Shop

      if (!shop) {
        throw handleErrorResponse(404, 'Shop not found')
      }
      const newReviewedValue = !shop?.reviewed

      const options = { new: true }
      const updatedShop: DocumentType<Shop> | null =
        await ShopModel.findOneAndUpdate(
          { _id: shopId },
          {
            reviewed: newReviewedValue,
          },
          options,
        )
      return updatedShop
    } catch (error) {
      console.error(error)
      return null
    }
  }

  async verifyShop(shopId: string): Promise<Shop | null> {
    try {
      const shop = (await ShopModel.findById(shopId)) as Shop

      if (!shop) {
        throw new Error('Shop not found')
      }

      if (shop.onboardingStatus !== ShopOnboardingStatus.Done) {
        throw handleErrorResponse(404, 'OOPS! Onboarding status not completed')
      }

      const options = { new: true }
      const updatedShop = (await ShopModel.findOneAndUpdate(
        { _id: shopId },
        { verified: !shop.verified },
        options,
      )) as DocumentType<Shop> | null

      return updatedShop
    } catch (error: any) {
      throw handleErrorResponse(404, error?.message)
    }
  }

  async featureShop(shopId: string): Promise<Shop | null> {
    try {
      const shop = (await ShopModel.findById(shopId)) as Shop

      if (!shop) {
        throw new Error('Shop not found')
      }

      if (shop.onboardingStatus !== ShopOnboardingStatus.Done) {
        throw handleErrorResponse(404, 'OOPS! Onboarding status not completed')
      }

      const options = { new: true }
      const updatedShop = (await ShopModel.findOneAndUpdate(
        { _id: shopId },
        { featured: !shop.featured },
        options,
      )) as DocumentType<Shop> | null

      return updatedShop
    } catch (error: any) {
      throw handleErrorResponse(404, error?.message)
    }
  }

  async findThemes(): Promise<ThemeListResponse> {
    try {
      // Use the paginate function with your ThemeModel and pagination options
      const paginationOptions: PaginationOptions = {
        first: 20,
        after: '',
        sortBy: '_id', // Change to the appropriate field for sorting
        sortDir: 'ASC', // Adjust the sorting direction as needed
      }

      const { edges, pageInfo } = await paginate(ThemeModel, paginationOptions)

      return {
        themeList: edges.map((ed: any) => ed.node),
        pageInfo,
      }
    } catch (error) {
      console.error('Error querying MongoDB:', error)
      return {
        themeList: [],
        pageInfo: {
          hasNextPage: false,
          totalCount: 0,
          endCursor: '',
        },
      }
    }
  }

  async followShop(shopId: string, userId: string): Promise<Follower | null> {
    try {
      // Check if the user is already following the shop
      const existingFollower = await FollowerModel.findOne({
        shop: shopId,
        user: userId,
      })

      if (existingFollower) {
        // If the user is already a follower, unfollow
        const deletedData = await FollowerModel.findByIdAndDelete(
          existingFollower._id,
        )

        return deletedData as unknown as Follower
      }
      // If the user is not a follower, follow
      const followerData = await FollowerModel.create({
        shop: shopId,
        user: userId,
      })
      return followerData as unknown as Follower
    } catch (_error) {
      throw handleErrorResponse(500, 'Server error')
    }
  }

  async isFollowing(shopId: string, userId: string): Promise<boolean> {
    const follower = await FollowerModel.findOne({
      shop: shopId,
      user: userId,
    })

    return !!follower
  }

  async getShopFollowers(shopId: string, cursor?: string): Promise<any> {
    try {
      const pageSize = 10 // Set your desired page size
      const query: any = {}

      if (cursor) {
        query._id = { $lt: new Types.ObjectId(cursor) }
      }

      const pathsToPopulate = ['user', 'shop']

      const followers = await FollowerModel.find({
        shop: shopId,
        ...query,
      })

        .sort({ _id: -1 })
        .limit(pageSize + 1)
        .populate(pathsToPopulate.map((path) => ({ path })))
        .exec()

      const hasNextPage = followers?.length > pageSize
      const edges = hasNextPage ? followers?.slice(0, -1) : followers

      const endCursor = hasNextPage
        ? edges[edges.length - 1]._id.toHexString()
        : null

      const totalCount = await FollowerModel.countDocuments({ shop: shopId })

      const pageInfo: FollowersPageInfo = {
        endCursor: endCursor || null || undefined,
        hasNextPage,
        totalCount,
      }

      return {
        followers: edges.map((node: any) => node?.user),
        pageInfo,
      }
    } catch (_error) {
      handleErrorResponse(500, 'Server error')
    }
  }

  async viewShop(shopId: string): Promise<any> {
    try {
      await ShopModel.updateOne(
        {
          _id: shopId,
        },
        { $inc: { views: 1 } },
      )

      return 'ok'
    } catch (_error) {
      handleErrorResponse(500, 'Server error')
    }
  }

  async deleteShop(shopId: string): Promise<string> {
    let session: ClientSession | null = null

    session = await startSession()
    session.startTransaction()

    try {
      const options = session ? { session } : {}

      // Delete the shop
      await ShopModel.deleteOne({ _id: shopId }, options)

      // Delete all posts related to the shop
      await PostModel.deleteMany({ shop: shopId }, options)

      // Delete all products related to the shop
      const products = await ProductModel.find({ shop: shopId }).session(session)
      const productIds = products.map((product) => product._id)

      // Delete all favorite products related to the shop
      await FavouriteProductModel.deleteMany({ shop: shopId }, options)

      // Delete home ad
      await HomeAdProductModel.deleteMany({ product: { $in: productIds } }, options)

      if (session) {
        await session.commitTransaction()
        session.endSession()
      }

      return 'deleted'
    } catch (_error) {
      if (session) {
        await session.abortTransaction()
        session.endSession()
      }
      throw new Error('Server error')
    }
  }

  async deleteAccount(id: string): Promise<string> {
    let session: ClientSession | null = null

    try {
      session = await startSession()
      session.startTransaction()

      const options = session ? { session } : {}

      // Find and delete the user
      const user = await UserModel.findByIdAndDelete({ _id: id })

      if (!user) {
        throw new Error('User not found')
      }

      // Find the shop owned by the user
      const shop = await ShopModel.findOne({ owner: id }).session(session)

      // Delete review associated with the user

      await ReviewModel.deleteMany({ user: id }).session(session)

      if (shop) {
        const shopId = shop._id

        // Perform deletions in parallel
        const shopDeletion = ShopModel.deleteOne({ _id: shopId }, options)
        const postsDeletion = PostModel.deleteMany({ shop: shopId }, options)
        const favoriteProductsDeletion = FavouriteProductModel.deleteMany(
          { shop: shopId },
          options,
        )

        // Find products related to the shop
        const products = await ProductModel.find({ shop: shopId }).session(session)
        const productIds = products.map((product) => product._id)

        // Delete the products related to the shop
        const productsDeletion = ProductModel.deleteMany(
          { _id: { $in: productIds } },
          options,
        )

        // Delete reviews for those products
        const reviewsDeletion = ReviewModel.deleteMany(
          { product: { $in: productIds } },
          options,
        )

        // Delete home ads for those products
        const homeAdDeletion = HomeAdProductModel.deleteMany(
          { product: { $in: productIds } },
          options,
        )

        await Promise.all([
          shopDeletion,
          postsDeletion,
          favoriteProductsDeletion,
          productsDeletion,
          reviewsDeletion,
          homeAdDeletion,
        ])
      }

      if (session) {
        await session.commitTransaction()
      }

      return 'deleted'
    } catch (error) {
      if (session) {
        await session.abortTransaction()
      }
      console.error('Error deleting user:', error)
      throw new Error('Failed to delete the user')
    } finally {
      if (session) {
        session.endSession()
      }
    }
  }

  async getShops(payload: ShopFilters): Promise<any> {
    try {
      const pageSize = 20 // Set your desired page size
      const query: any = {}

      if (payload.endCursor) {
        query._id = { $lt: new Types.ObjectId(payload.endCursor) }
      }

      // Text search query
      if (payload?.query) {
        query.$text = { $search: payload.query }
      }

      if (payload?.status) {
        switch (payload.status) {
          case ShopOnboardingStatus.Done:
            query.onboardingStatus = ShopOnboardingStatus.Done
            break
          case ShopOnboardingStatus.WaitingShopReason:
            query.onboardingStatus = ShopOnboardingStatus.WaitingShopReason
            break
          case ShopOnboardingStatus.WaitingBasicInfoSetup:
            query.onboardingStatus = ShopOnboardingStatus.WaitingBasicInfoSetup
            break
          case ShopOnboardingStatus.WaitingSocialLinks:
            query.onboardingStatus = ShopOnboardingStatus.WaitingSocialLinks
            break
          case ShopOnboardingStatus.WaitingThemeSelection:
            query.onboardingStatus = ShopOnboardingStatus.WaitingThemeSelection
            break
          case ShopOnboardingStatus.WaitingShopLaunch:
            query.onboardingStatus = ShopOnboardingStatus.WaitingShopLaunch
            break
          default:
            console.log('not recognized status', payload.status)
          // Handle default case if needed
        }
      }

      const shopsResponse = await ShopModel.find({
        ...query,
      })
        .sort({ _id: -1 })
        .limit(pageSize + 1)
        .populate({
          path: 'basicInfo.place',
          populate: {
            path: 'county',
          },
        })
        .exec()

      const hasNextPage = shopsResponse?.length > pageSize
      const edges = hasNextPage ? shopsResponse?.slice(0, -1) : shopsResponse

      // Fetch followers count for each shop asynchronously
      /*  const shopsWithCounts = await Promise.all(
        edges.map(async (shop: any) => {
          const followersCount = await FollowerModel.countDocuments({
            shop: shop._id,
          })
          const inquiriesCount = await InquiryModel.countDocuments({
            shop: shop._id,
          })
          return {
            ...shop.toObject(),
            followersCount,
            inquiriesCount,
          }
        }),
      ) */

      const endCursor = hasNextPage
        ? edges[edges.length - 1]._id.toHexString()
        : null

      const totalCount = await ShopModel.countDocuments()

      const pageInfo: ShopsPageInfo = {
        endCursor: endCursor || null || undefined,
        hasNextPage,
        totalCount,
      }

      return {
        shopList: edges.map((node: any) => node),
        pageInfo,
      }
    } catch (_error) {
      handleErrorResponse(500, 'Server error')
    }
  }

  async getFeaturedShops(): Promise<any> {
    try {
      const pageSize = 6 // Set your desired page size

      const shopsResponse = await ShopModel.find({
        featured: true,
      })
        .sort({ _id: -1 })
        .limit(pageSize + 1)
        .populate({
          path: 'basicInfo.place',
          populate: {
            path: 'county',
          },
        })
        .exec()

      const hasNextPage = shopsResponse?.length > pageSize
      const edges = hasNextPage ? shopsResponse?.slice(0, -1) : shopsResponse

      const endCursor = hasNextPage
        ? edges[edges.length - 1]._id.toHexString()
        : null

      const totalCount = await ShopModel.countDocuments()

      const pageInfo: ShopsPageInfo = {
        endCursor: endCursor || null || undefined,
        hasNextPage,
        totalCount,
      }

      return {
        shopList: edges.map((node: any) => node),
        pageInfo,
      }
    } catch (_error) {
      handleErrorResponse(500, 'Server error')
    }
  }

  async verifyOtp(email: string): Promise<string> {
    try {
      const user = await UserModel.findOne({ email }).select('otp otpExpiresAt')

      if (!user) {
        throw handleErrorResponse(404, 'User not found')
      }

      // OTP is valid, clear it
      await UserModel.updateOne(
        { email },
        { emailVerified: true, $unset: { otp: 1, otpExpiresAt: 1 } },
      )

      return 'OTP verified successfully'
    } catch (error) {
      console.error('Error verifying OTP:', error)
      throw handleErrorResponse(500, 'Server error while verifying OTP')
    }
  }

  async deleteUserOtp(email: string): Promise<string> {
    try {
      const user = await UserModel.findOneAndUpdate(
        { email },
        { $unset: { otp: 1, otpExpiresAt: 1 } }, // Remove the fields
        { new: true },
      )

      if (!user) {
        throw handleErrorResponse(404, 'User not found')
      }

      return 'OTP successfully deleted'
    } catch (error) {
      throw handleErrorResponse(500, 'Server error while deleting OTP')
    }
  }
}
