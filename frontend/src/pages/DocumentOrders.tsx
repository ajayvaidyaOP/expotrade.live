'use client';

import * as React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowLeft, CalendarClock, ClipboardList, CreditCard, Loader2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { ORDER_STATUS, parseFileAnswer, rupees } from '@/components/documents/doc-ui';
import { documentsService } from '@/services/documents.service';
import { payDocumentOrder } from '@/lib/razorpay';
import { apiError } from '@/lib/api';
import { formatDate, formatDateTime } from '@/lib/format';
import { isDemoMode } from '@/lib/demo';
import { toast } from '@/hooks/use-toast';
import type { DocOrder } from '@/types/documents';

/** The customer's document orders: status, delivery date, pay-now for unpaid ones. */
export default function DocumentOrders() {
  const queryClient = useQueryClient();
  const ordersQ = useQuery({ queryKey: ['doc-orders'], queryFn: documentsService.myOrders });
  const orders = ordersQ.data || [];
  const [viewing, setViewing] = React.useState<DocOrder | null>(null);
  const [busyId, setBusyId] = React.useState<number | null>(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['doc-orders'] });

  const pay = async (order: DocOrder) => {
    if (isDemoMode()) {
      toast({ title: 'Demo mode', description: 'Payments are disabled in the demo.' });
      return;
    }
    setBusyId(order.id);
    try {
      const result = await payDocumentOrder(order);
      if (result === 'paid') {
        toast({ title: 'Payment received', description: `Order ${order.orderNo} is with our team.`, variant: 'success' });
      }
    } catch (e) {
      toast({ title: 'Payment not completed', description: apiError(e, 'Please try again.'), variant: 'destructive' });
    } finally {
      setBusyId(null);
      refresh();
    }
  };

  const cancel = async (order: DocOrder) => {
    setBusyId(order.id);
    try {
      await documentsService.cancelOrder(order.id);
      toast({ title: 'Order cancelled', description: `${order.orderNo} was cancelled.` });
      setViewing(null);
    } catch (e) {
      toast({ title: 'Could not cancel', description: apiError(e, 'Please try again.'), variant: 'destructive' });
    } finally {
      setBusyId(null);
      refresh();
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <Link to="/documents" className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> All documents
        </Link>
        <PageHeader eyebrow="Export documentation" title="My document orders" description="Track your requests. Finished documents are emailed to you." />
      </div>

      {ordersQ.isLoading ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>
      ) : ordersQ.isError ? (
        <EmptyState icon={ClipboardList} title="Could not load your orders" action={<Button onClick={() => ordersQ.refetch()}>Retry</Button>} />
      ) : orders.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No orders yet" description="Pick a document to get started." action={<Button asChild><Link to="/documents">Browse documents</Link></Button>} />
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const status = ORDER_STATUS[order.status];
            return (
              <Card key={order.id}>
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[15px] font-bold">{order.serviceName}</p>
                      <Badge variant={status.badge}>{status.label}</Badge>
                    </div>
                    <p className="text-[12.5px] text-muted-foreground">
                      {order.orderNo} · {order.planName || 'Standard'} · {rupees(order.amount)} · placed {formatDate(order.createdAt)}
                    </p>
                    <p className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
                      <CalendarClock className="h-3.5 w-3.5" />
                      {order.status === 'PAID' || order.status === 'IN_PROGRESS'
                        ? `Expected by ${formatDate(order.expectedDeliveryDate)}`
                        : status.hint}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {order.status === 'PENDING_PAYMENT' && (
                      <Button size="sm" onClick={() => pay(order)} disabled={busyId === order.id}>
                        {busyId === order.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />} Pay {rupees(order.amount)}
                      </Button>
                    )}
                    <Button size="sm" variant="outline" onClick={() => setViewing(order)}>Details</Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={Boolean(viewing)} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-w-lg">
          {viewing && (
            <>
              <DialogHeader>
                <DialogTitle>{viewing.serviceName}</DialogTitle>
                <DialogDescription>
                  {viewing.orderNo} · <Badge variant={ORDER_STATUS[viewing.status].badge}>{ORDER_STATUS[viewing.status].label}</Badge>
                </DialogDescription>
              </DialogHeader>
              <dl className="grid grid-cols-[130px_1fr] gap-x-3 gap-y-2 text-[13.5px]">
                <dt className="text-muted-foreground">Plan</dt><dd className="font-semibold">{viewing.planName || '—'}</dd>
                <dt className="text-muted-foreground">Amount</dt><dd className="font-semibold">{rupees(viewing.amount)}</dd>
                <dt className="text-muted-foreground">Placed</dt><dd>{formatDateTime(viewing.createdAt)}</dd>
                {viewing.paidAt && (<><dt className="text-muted-foreground">Paid</dt><dd>{formatDateTime(viewing.paidAt)}</dd></>)}
                {viewing.expectedDeliveryDate && (<><dt className="text-muted-foreground">Expected by</dt><dd>{formatDate(viewing.expectedDeliveryDate)}</dd></>)}
                <dt className="text-muted-foreground">Contact</dt><dd>{viewing.contactName}<br />{viewing.contactEmail} · {viewing.contactPhone}</dd>
                {viewing.answers.map((a) => (
                  <React.Fragment key={a.key}>
                    <dt className="text-muted-foreground">{a.label}</dt>
                    <dd className="whitespace-pre-wrap break-words">{parseFileAnswer(a.value)?.name ?? a.value}</dd>
                  </React.Fragment>
                ))}
                {viewing.supportNotes && (<><dt className="text-muted-foreground">Note from support</dt><dd className="whitespace-pre-wrap">{viewing.supportNotes}</dd></>)}
              </dl>
              <DialogFooter>
                {viewing.status === 'PENDING_PAYMENT' && (
                  <Button variant="outline" onClick={() => cancel(viewing)} disabled={busyId === viewing.id}>
                    <XCircle className="h-4 w-4" /> Cancel order
                  </Button>
                )}
                <Button variant="outline" onClick={() => setViewing(null)}>Close</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
