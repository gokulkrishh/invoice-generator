import { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: 'https://invoice-generator-tax.vercel.app',
      lastModified: new Date(),
    },
  ]
}
