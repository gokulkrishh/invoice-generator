import type { FormData } from '@/app/components/context/form'

import { formatCurrency } from '@/app/lib/utils'

import { splitByFont } from './fonts'

type InvoiceTemplateProps = {
  formData: FormData
  totalItemsAmount: string
  currencyCode: string
}

/**
 * Print version of `app/components/preview.tsx`; keep the two in sync.
 *
 * It uses plain CSS because bloodpdf silently ignores escaped class selectors (`.md\:w-full`, `.w-\[860px\]`) and
 * logical properties (`padding-inline`), which Tailwind relies on. Check the PDF after changing the CSS: unsupported
 * rules are dropped without a warning.
 */
export const INVOICE_CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Geist'; font-size: 11.2px; line-height: 19.2px; color: #000; }
  .fallback { font-family: 'Noto Sans'; }
  .strong { font-weight: 600; }
  .lines { white-space: pre-line; }

  .columns { display: flex; justify-content: space-between; }
  .left { width: 358px; }
  .right { width: 256px; }
  .parties { margin-top: 16px; }
  .name { font-size: 16px; line-height: 22.4px; font-weight: 600; margin-bottom: 12.8px; }
  .number { font-size: 14.4px; line-height: 22.4px; font-weight: 600; margin-bottom: 9.6px; }
  .heading { font-size: 12.8px; line-height: 19.2px; font-weight: 600; }
  .field { margin-bottom: 3.2px; }
  .dates { border-collapse: collapse; }
  .dates td { padding: 0 0 3.2px 0; vertical-align: top; }
  .dates .label { width: 115px; font-weight: 600; }

  .items { width: 100%; margin-top: 32px; border-collapse: collapse; table-layout: fixed; line-height: 16px; border-bottom: 1px solid #000; }
  .items th { font-weight: 600; text-align: left; border-bottom: 1px solid #000; }
  .items th, .items td { padding: 6.4px 6.4px 6.4px 0; vertical-align: middle; }
  .items .no { padding-left: 6.4px; }
  .items tr { break-inside: avoid; }
  .items td, .lines, .name, .number, .field { overflow-wrap: anywhere; }

  .total { margin-top: 32px; margin-bottom: 19.2px; font-size: 16px; line-height: 22.4px; font-weight: 600; letter-spacing: -0.4px; text-align: right; }
  .terms { width: 358px; break-inside: avoid; }
  .footnotes { margin-top: 128px; padding-top: 12.8px; border-top: 1px solid #000; break-inside: avoid; }
`

function Text({ children }: { children?: string | number | null }) {
  return splitByFont(String(children ?? '')).map(({ text, fallback }, index) =>
    fallback ? (
      <span className="fallback" key={index}>
        {text}
      </span>
    ) : (
      text
    ),
  )
}

export default function InvoiceTemplate({ formData, totalItemsAmount, currencyCode }: InvoiceTemplateProps) {
  return (
    <>
      <div className="columns">
        <div className="left">
          <div className="name">
            <Text>{formData.name}</Text>
          </div>
          <div className="heading">From Address</div>
          <div className="lines">
            <Text>{formData.fromAddress}</Text>
          </div>
        </div>
        <div className="right">
          <div className="number">
            Invoice <Text>{formData.invoiceNo}</Text>
          </div>
          <div className="field">
            <span className="strong">Email:</span> <Text>{formData.email}</Text>
          </div>
          <div className="field">
            <span className="strong">Phone Number:</span> <Text>{formData.phoneNumber}</Text>
          </div>
          <div className="field">
            <span className="strong">TAX/GSTIN:</span> <Text>{formData.tax}</Text>
          </div>
        </div>
      </div>

      <div className="columns parties">
        <div className="left">
          <div className="heading">To Address</div>
          <div className="lines">
            <Text>{formData.toAddress}</Text>
          </div>
        </div>
        <div className="right">
          <table className="dates">
            <tbody>
              <tr>
                <td className="label">Performance Period:</td>
                <td>
                  {formData.performanceFrom} - {formData.performanceTo}
                </td>
              </tr>
              <tr>
                <td className="label">Due Date:</td>
                <td>{formData.dueDate}</td>
              </tr>
              <tr>
                <td className="label">Invoice Date:</td>
                <td>{formData.invoiceDate}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <table className="items">
        <colgroup>
          <col style={{ width: '38px' }} />
          <col style={{ width: '199px' }} />
          <col style={{ width: '70px' }} />
          <col style={{ width: '70px' }} />
          <col style={{ width: '199px' }} />
          <col style={{ width: '128px' }} />
        </colgroup>
        <thead>
          <tr>
            <th className="no">No.</th>
            <th>Name</th>
            <th>Price</th>
            <th>Quantity</th>
            <th>Description</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {formData.items?.map((item, index) => (
            <tr key={`${item.id}-${index}`}>
              <td className="no">{item.id}.</td>
              <td>
                <Text>{item.name}</Text>
              </td>
              <td>{item.price}</td>
              <td>{item.quantity}</td>
              <td>
                <Text>{item.description}</Text>
              </td>
              <td>
                <Text>{formatCurrency(item.totalAmount, 'en', currencyCode)}</Text>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="total">
        Total Amount: <Text>{totalItemsAmount}</Text>
      </div>

      <div className="terms">
        <div className="heading">Terms of Payment</div>
        <div className="lines">
          <Text>{formData.termsOfPayment}</Text>
        </div>
      </div>

      {formData.footnote1?.length || formData.footnote2?.length ? (
        <div className="columns footnotes">
          <div className="right lines">
            <Text>{formData.footnote1}</Text>
          </div>
          <div className="right lines">
            <Text>{formData.footnote2}</Text>
          </div>
        </div>
      ) : null}
    </>
  )
}
