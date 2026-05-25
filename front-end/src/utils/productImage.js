import { PRODUCT_IMAGE_BASE_URL } from '../constant/ApiConfig';

const fallbackProductImage = require('../assets/images/img/no_image.png');

export const resolveProductImageSource = imageName => {
  const normalizedImage =
    typeof imageName === 'string' ? imageName.trim() : '';

  if (!normalizedImage || normalizedImage.toLowerCase() === 'no_image.png') {
    return fallbackProductImage;
  }

  return {
    uri: `${PRODUCT_IMAGE_BASE_URL}${normalizedImage}`,
  };
};