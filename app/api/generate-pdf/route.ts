import { NextRequest, NextResponse } from 'next/server'

import { type BloodPdfEngine, createEngine } from 'bloodpdf'

import type { FormData } from '@/app/components/context/form'

import { FONTS, findUnsupportedCharacters } from './fonts'
import InvoiceTemplate, { INVOICE_CSS } from './template'

let enginePromise: Promise<BloodPdfEngine> | undefined

// Compile the WASM module and register fonts once per server instance
function getEngine() {
  enginePromise ??= createEngine().then((engine) => {
    FONTS.forEach((font) => engine.registerFont(font))
    return engine
  })
  return enginePromise
}

export async function POST(request: NextRequest) {
  const {
    formData,
    totalItemsAmount,
    currencyCode,
  }: {
    formData: FormData
    totalItemsAmount: string
    currencyCode: string
  } = await request.json()

  try {
    // Next.js doesn't allow a static import of react-dom/server in the app directory
    const { renderToStaticMarkup } = (await import('react-dom/server')).default
    const markup = renderToStaticMarkup(InvoiceTemplate({ formData, totalItemsAmount, currencyCode }))

    const engine = await getEngine()
    const pdf = engine.render(`<!DOCTYPE html><html lang="en"><body>${markup}</body></html>`, {
      css: INVOICE_CSS,
      pageSize: 'A4',
      margin: { top: '51px', right: '45px', bottom: '45px', left: '45px' },
    })

    // Set the headers to indicate a file attachment
    const headers = new Headers()
    headers.set('Content-Disposition', `attachment; filename=invoice_${formData.invoiceNo}.pdf`)
    headers.set('Content-Length', pdf.length.toString())
    headers.set('Content-Type', 'application/pdf')

    // Let the client warn about characters that show up as boxes in the PDF
    const unsupported = findUnsupportedCharacters(JSON.stringify(formData))
    if (unsupported.length) {
      headers.set('X-Unsupported-Characters', encodeURIComponent(unsupported.slice(0, 10).join('')))
    }

    return new NextResponse(Buffer.from(pdf), { status: 200, headers })
  } catch (error) {
    // The WASM instance can't be trusted after a trap, so start the next request with a new one
    enginePromise = undefined
    console.error('Error generating PDF:', error)
    return new NextResponse('Error generating PDF', { status: 500 })
  }
}
