# Export Documentation Services

Customers pick a document (IEC, DSC, ICEGATE, AD Code, APEDA/RCMC, FSSAI ...), fill a form, pay with
Razorpay, and our support team registers it and emails it in the promised working days.
Everything below is managed from the admin panel.

## Customer flow
1. **Export Documents** (sidebar) -> card grid of documents.
2. Document page: choose a plan, enter contact details, fill the fields the admin configured, **Submit & pay**.
3. The server saves the order (price read from the plan in the database), creates the Razorpay order,
   and only marks the order **Paid** after the Razorpay signature is verified (or the webhook confirms it).
4. **My orders** shows status and the expected delivery date. An unpaid order has a **Pay** button.

## Admin
* **Document Services** -> add/hide documents, edit plans and prices, edit the form fields (type, required,
  dropdown choices, order). New documents start hidden; they appear for customers once they have an active plan
  and "Visible to customers" is on.
* **Document Orders** -> every paid order with all answers. Set *In progress* / *Completed* / *Cancelled* and add a
  note (the customer sees it). Customers are emailed on In progress / Completed when SMTP is configured.
* Support is also emailed on every new paid order (`SUPPORT_EMAIL`, needs `MAIL_HOST`). Without SMTP the order
  still appears in Document Orders.
* Refunds: issue them in the Razorpay dashboard; the webhook marks the order *Refunded*.

## Order status
PENDING_PAYMENT -> PAID -> IN_PROGRESS -> COMPLETED (or CANCELLED / REFUNDED)

## Install
1. Copy the files from the zip over your project (same folder structure).
2. Add the routes and menu items below (App.tsx, nav-items.ts).
3. Restart the backend. Flyway runs `V8__export_documentation_services.sql` and seeds 14 documents.
4. **Seed prices are placeholders.** Set the real prices in Admin > Document Services > Plans & prices.

### App.tsx
```tsx
const Documents = React.lazy(() => import('@/pages/Documents'));
const DocumentOrderForm = React.lazy(() => import('@/pages/DocumentOrderForm'));
const DocumentOrders = React.lazy(() => import('@/pages/DocumentOrders'));
const AdminDocuments = React.lazy(() => import('@/pages/AdminDocuments'));
const AdminDocumentEditor = React.lazy(() => import('@/pages/AdminDocumentEditor'));
const AdminDocumentOrders = React.lazy(() => import('@/pages/AdminDocumentOrders'));

// inside the RequireAuth > MainLayout routes
<Route path="/documents" element={<Documents />} />
<Route path="/documents/orders" element={<DocumentOrders />} />
<Route path="/documents/:id" element={<DocumentOrderForm />} />

// inside the RequireAdmin routes
<Route path="/admin/documents" element={<AdminDocuments />} />
<Route path="/admin/documents/:id" element={<AdminDocumentEditor />} />
<Route path="/admin/document-orders" element={<AdminDocumentOrders />} />
```

### components/layout/nav-items.ts
```ts
import { FileCheck2, ClipboardList } from 'lucide-react';   // add to the existing lucide import

// end of MARKET_ITEMS
{ label: 'Export Documents', shortLabel: 'Documents', href: '/documents', icon: FileCheck2 },

// in ADMIN_ITEMS, before "Users & Subscriptions"
{ label: 'Document Services', shortLabel: 'Docs', href: '/admin/documents', icon: FileCheck2 },
{ label: 'Document Orders', shortLabel: 'Orders', href: '/admin/document-orders', icon: ClipboardList },
```

### Backend change to an existing file: PaymentService.java
The zip contains the full updated file. If you changed your own copy, apply only these edits:
* inject `DocumentOrderService documentOrderService` in the constructor;
* in `verifyAndActivate` and `reconcilePaid`, after the payment is saved as SUCCESS:
  `if (DocumentOrderService.isDocumentPayment(payment)) { documentOrderService.onPaid(payment); return ...; }`
* in `reconcileRefunded`, after saving REFUNDED: `if (DocumentOrderService.isDocumentPayment(payment)) { documentOrderService.onRefunded(payment); return; }`

Optional: add `app.support.email: ${SUPPORT_EMAIL:support@expotrade.live}` to application.yml (a default is built in).

## Not included yet
* **File uploads** (PAN, Aadhaar, cancelled cheque). The form collects typed details only; support asks for scans by
  email. Uploads need a storage decision (disk or S3) and virus/size checks, so they are a separate step.
