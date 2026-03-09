import { ProductModel } from '../entities/Product'
import { ShopOnboardingStatus } from '../types/enums'

/**
 * Compare two ShopOnboardingStatus values.
 * @param currentStatus The current status to compare.
 * @param targetStatus The target status to compare against.
 * @returns 'below' if currentStatus is below targetStatus,
 *          'above' if currentStatus is above targetStatus,
 *          'same' if they are the same.
 */
export function compareOnboardingStatus(
    currentStatus: ShopOnboardingStatus,
    targetStatus: ShopOnboardingStatus
): 'below' | 'above' | 'same' {
    const statuses = Object.values(ShopOnboardingStatus)
    const currentIndex = statuses.indexOf(currentStatus)
    const targetIndex = statuses.indexOf(targetStatus)

    if (currentIndex < 0 || targetIndex < 0) {
        throw new Error('Invalid onboarding status')
    }

    if (currentIndex < targetIndex) {
        return 'below'
    }
    if (currentIndex > targetIndex) {
        return 'above'
    }
    return 'same'
}

export async function slugify(input: string): Promise<string> {
    let slug = input
        .toLowerCase()
        .replace(/[^\w\s-]/g, '') // Remove non-word characters except whitespace and hyphens
        .replace(/\s+/g, '-') // Replace spaces with hyphens
        .replace(/--+/g, '-') // Replace consecutive hyphens with a single hyphen
        .trim() // Trim leading and trailing hyphens

    // Check if the generated slug already exists
    let existingProduct = await ProductModel.findOne({ slug: slug }).exec()
    if (existingProduct) {
        // If slug already exists, append a unique identifier
        let counter = 1
        let newSlug = slug
        while (existingProduct) {
            newSlug = `${slug}-${counter}`
            existingProduct = await ProductModel.findOne({ slug: newSlug }).exec()
            counter++
        }
        slug = newSlug
    }

    return slug
}
