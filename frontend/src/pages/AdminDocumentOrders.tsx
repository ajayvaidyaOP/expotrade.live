'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ClipboardCopy, ClipboardList, Download, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { FormField } from '@/components/layout/AuthLayout';
import { ORDER_STATUS, parseFileAnswer, rupees } from '@/components/documents/doc-ui';
import { documentsService } from '@/services/documents.service';
import { apiError } from '@/lib/api';
import { formatDate, formatDateTime } from '@/lib/format';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import type { DocOrder } from '@/types/documents';

const FILTERS = [
  { value: 'ALL', label: 'All' },
  { value: 'PAID', label: 'New (paid)' },
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'PENDING_PAYMENT', label: 'Unpaid' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'REFUNDED', label: 'Refunded' },
];

/** Support queue: paid orders with everything the customer filled in. */
export default function AdminDocumentOrders() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = React.useState('PAID');
  const ordersQ = useQuery({ queryKey: ['doc-orders-admin', filter], queryFn: () => documentsService.adminOrders(filter) });
  const orders = ordersQ.data || [];

  const [viewing, setViewing] = React.useState<DocOrder | null>(null);
  const [status, setStatus] = React.useState('IN_PROGRESS');
  const [notes, setNotes] = React.useState('');

  const open = (order: DocOrder) => {
    setViewing(order);
    setNotes(order.supportNotes || '');
    setStatus(order.status === 'PAID' ? 'IN_PROGRESS' : ['IN_PROGRESS', 'COMPLETED', 'CANCELLED'].includes(order.status) ? order.status : 'CANCELLED');
  };

  const update = useMutation({
    mutationFn: () => documentsService.updateOrderStatus(viewing!.id, { status, supportNotes: notes.trim() || null }),
    onSuccess: (updated) => {
      toast({
        title: 'Order updated',
        description: updated.status === 'COMPLETED' || updated.status === 'IN_PROGRESS' ? 'The customer was emailed (if mail is configured).' : undefined,
        variant: 'success',
      });
      setViewing(null);
      queryClient.invalidateQueries({ queryKey: ['doc-orders-admin'] });
    },
    onError: (e) => toast({ title: 'Could not update', description: apiError(e, 'Please try again.'), variant: 'destructive' }),
  });

  const copy = async (order: DocOrder) => {
    const text = [
      `Order ${order.orderNo} - ${order.serviceName} (${order.planName || 'Standard'})`,
      `Paid: ${rupees(order.amount)} | Deliver by: ${formatDate(order.expectedDeliveryDate)}`,
      `Customer: ${order.contactName} | ${order.contactEmail} | ${order.contactPhone}`,
      '',
      ...order.answers.map((a) => `${a.label}: ${parseFileAnswer(a.value)?.name ?? a.value} ${parseFileAnswer(a.value) ? '(file - download from the order)' : ''}`.trim()),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: 'Copied', description: 'Order details are on your clipboard.' });
    } catch {
      toast({ title: 'Could not copy', variant: 'destructive' });
    }
  };

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Document Orders"
        description="Customers who paid for a document appear here with all their details. Register the document, then mark the order completed."
        actions={<Button asChild variant="outline"><Link to="/admin/documents">Manage documents</Link></Button>}
      />

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Order status filter">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            aria-pressed={filter === f.value}
            onClick={() => setFilter(f.value)}
            className={cn(
              'min-h-[34px] rounded-full border px-3.5 text-[12.5px] font-bold transition-colors',
              filter === f.value ? 'border-brand-600 bg-brand-600 text-white' : 'border-border bg-card text-muted-foreground hover:border-brand-300 hover:text-foreground'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <Card className="overflow-hidden">
        <CardContent className="p-0 sm:p-0">
          {ordersQ.isLoading ? (
            <div className="space-y-3 p-5">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-12 rounded-xl" />)}</div>
          ) : ordersQ.isError ? (
            <EmptyState icon={ClipboardList} title="Could not load the orders" action={<Button onClick={() => ordersQ.refetch()}>Retry</Button>} />
          ) : orders.length === 0 ? (
            <EmptyState icon={ClipboardList} title="No orders here" description="New paid orders will show up in this list." />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order</TableHead><TableHead>Document</TableHead><TableHead>Customer</TableHead><TableHead>Amount</TableHead><TableHead>Deliver by</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Open</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((o) => {
                    const overdue = (o.status === 'PAID' || o.status === 'IN_PROGRESS') && o.expectedDeliveryDate && o.expectedDeliveryDate < today;
                    return (
                      <TableRow key={o.id}>
                        <TableCell className="whitespace-nowrap text-[13px] font-semibold">{o.orderNo}<span className="block text-[11.5px] font-normal text-muted-foreground">{formatDateTime(o.paidAt || o.createdAt)}</span></TableCell>
                        <TableCell><span className="block font-semibold">{o.serviceName}</span><span className="block text-[11.5px] text-muted-foreground">{o.planName || '—'}</span></TableCell>
                        <TableCell className="text-[13px]">{o.contactName}<span className="block text-[11.5px] text-muted-foreground">{o.contactPhone}</span></TableCell>
                        <TableCell className="whitespace-nowrap text-[13px] font-semibold">{rupees(o.amount)}</TableCell>
                        <TableCell className="whitespace-nowrap text-[13px]">
                          {formatDate(o.expectedDeliveryDate)}
                          {overdue && <Badge variant="danger" className="ml-1.5">Late</Badge>}
                        </TableCell>
                        <TableCell><Badge variant={ORDER_STATUS[o.status].badge}>{ORDER_STATUS[o.status].label}</Badge></TableCell>
                        <TableCell className="text-right"><Button size="sm" variant="outline" onClick={() => open(o)}>Open</Button></TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={Boolean(viewing)} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-w-2xl">
          {viewing && (
            <>
              <DialogHeader>
                <DialogTitle>{viewing.serviceName} · {viewing.orderNo}</DialogTitle>
                <DialogDescription>
                  <Badge variant={ORDER_STATUS[viewing.status].badge}>{ORDER_STATUS[viewing.status].label}</Badge>{' '}
                  {viewing.planName} · {rupees(viewing.amount)}
                </DialogDescription>
              </DialogHeader>

              <dl className="grid grid-cols-[150px_1fr] gap-x-3 gap-y-2 rounded-xl border border-border p-4 text-[13.5px]">
                <dt className="text-muted-foreground">Customer</dt>
                <dd className="font-semibold">{viewing.contactName}</dd>
                <dt className="text-muted-foreground">Send documents to</dt>
                <dd className="break-all font-semibold">{viewing.contactEmail}</dd>
                <dt className="text-muted-foreground">Mobile</dt>
                <dd>{viewing.contactPhone}</dd>
                {viewing.customerEmail && viewing.customerEmail !== viewing.contactEmail && (<><dt className="text-muted-foreground">Account email</dt><dd className="break-all">{viewing.customerEmail}</dd></>)}
                <dt className="text-muted-foreground">Paid</dt>
                <dd>{formatDateTime(viewing.paidAt)}</dd>
                <dt className="text-muted-foreground">Deliver by</dt>
                <dd>{formatDate(viewing.expectedDeliveryDate)} ({viewing.turnaroundDays} working days)</dd>
                {viewing.answers.map((a) => (
                  <React.Fragment key={a.key}>
                    <dt className="text-muted-foreground">{a.label}</dt>
                    <dd className="whitespace-pre-wrap break-words">
                      {parseFileAnswer(a.value) ? (
                        <button
                          type="button"
                          className="inline-flex items-center gap-1.5 font-semibold text-brand-700 underline underline-offset-4 dark:text-brand-300"
                          onClick={() => {
                            const f = parseFileAnswer(a.value)!;
                            documentsService.downloadFile(f.id, f.name).catch((e) =>
                              toast({ title: 'Could not download', description: apiError(e, 'Please try again.'), variant: 'destructive' }));
                          }}
                        >
                          <Download className="h-4 w-4" /> {parseFileAnswer(a.value)!.name}
                        </button>
                      ) : a.value}
                    </dd>
                  </React.Fragment>
                ))}
              </dl>

              {['PAID', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].includes(viewing.status) ? (
                <div className="grid gap-3.5 sm:grid-cols-[200px_1fr]">
                  <FormField label="Set status">
                    <Select value={status} onValueChange={setStatus}>
                      <SelectTrigger aria-label="Set status"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="IN_PROGRESS">In progress</SelectItem>
                        <SelectItem value="COMPLETED">Completed</SelectItem>
                        <SelectItem value="CANCELLED">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormField>
                  <FormField label="Note (customer sees it on My orders)" htmlFor="o-notes">
                    <Textarea id="o-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Certificate number, or what is still needed" />
                  </FormField>
                </div>
              ) : (
                <p className="text-[13px] text-muted-foreground">{ORDER_STATUS[viewing.status].hint}</p>
              )}

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => copy(viewing)}><ClipboardCopy className="h-4 w-4" /> Copy details</Button>
                <Button type="button" variant="outline" onClick={() => setViewing(null)}>Close</Button>
                {['PAID', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].includes(viewing.status) && (
                  <Button type="button" onClick={() => update.mutate()} disabled={update.isPending}>
                    {update.isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : 'Save'}
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
