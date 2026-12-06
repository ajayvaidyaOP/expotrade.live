'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ClipboardList, Clock, FileText, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { DocIcon, rupees } from '@/components/documents/doc-ui';
import { documentsService } from '@/services/documents.service';
import { cn } from '@/lib/utils';

/** "Let's get you started": the customer picks the document they want registered. */
export default function Documents() {
  const servicesQ = useQuery({ queryKey: ['doc-services'], queryFn: documentsService.list });
  const [search, setSearch] = React.useState('');
  const [category, setCategory] = React.useState('All');

  const services = servicesQ.data || [];
  const categories = React.useMemo(
    () => ['All', ...Array.from(new Set(services.map((s) => s.category).filter(Boolean) as string[]))],
    [services]
  );
  const visible = services.filter(
    (s) =>
      (category === 'All' || s.category === category) &&
      (!search.trim() || `${s.name} ${s.description || ''}`.toLowerCase().includes(search.trim().toLowerCase()))
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow="Export documentation"
        title="Export Documents"
        description="Choose the document you need, fill in the form and pay online. Our team registers it and emails it to you."
        actions={
          <Button asChild variant="outline">
            <Link to="/documents/orders">
              <ClipboardList className="h-4 w-4" /> My orders
            </Link>
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search documents"
            aria-label="Search documents"
            className="pl-10"
          />
        </div>
        {categories.length > 2 && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Document category">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
                className={cn(
                  'min-h-[34px] rounded-full border px-3.5 text-[12.5px] font-bold transition-colors',
                  category === c
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-border bg-card text-muted-foreground hover:border-brand-300 hover:text-foreground'
                )}
              >
                {c}
              </button>
            ))}
          </div>
        )}
      </div>

      {servicesQ.isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-2xl" />)}
        </div>
      ) : servicesQ.isError ? (
        <EmptyState icon={FileText} title="Could not load the documents" description="Please retry in a moment." action={<Button onClick={() => servicesQ.refetch()}>Retry</Button>} />
      ) : visible.length === 0 ? (
        <EmptyState icon={FileText} title="No documents found" description={services.length ? 'Try a different search.' : 'No documents are available right now. Please check back soon.'} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {visible.map((service) => (
            <Link
              key={service.id}
              to={`/documents/${service.id}`}
              className="group flex flex-col items-center rounded-2xl border border-border bg-card p-4 text-center shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lift focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20 sm:p-5"
            >
              <span className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 transition-colors group-hover:bg-brand-100 dark:bg-brand-950 dark:text-brand-300">
                <DocIcon iconKey={service.iconKey} className="h-8 w-8" />
              </span>
              <span className="text-[14px] font-bold leading-snug">{service.name}</span>
              <span className="mt-1.5 text-[12.5px] font-semibold text-brand-700 dark:text-brand-300">
                From {rupees(service.startingPrice)}
              </span>
              <span className="mt-1 inline-flex items-center gap-1 text-[11.5px] text-muted-foreground">
                <Clock className="h-3 w-3" /> {service.turnaroundDays} working days
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
