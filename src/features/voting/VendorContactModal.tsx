"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Mail, MessageCircle, X, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Vendor } from "@/types/domain.types";

interface VendorContactModalProps {
  open: boolean;
  onClose: () => void;
  vendors: Vendor[];
  voterIdPriceCents?: number;
}

export function VendorContactModal({
  open,
  onClose,
  vendors,
  voterIdPriceCents = 7500,
}: VendorContactModalProps) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const priceDisplay = `$${(voterIdPriceCents / 100).toFixed(2)} USD`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="vendor-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-border bg-[#1B1B1E] p-6 text-foreground shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2 text-primary">
            <ShieldAlert className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-widest">
              Verification Needed
            </span>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <h2 id="vendor-modal-title" className="mt-2 font-serif text-2xl font-bold">
          Voter ID Required
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          You need a verified and active Voter ID ({priceDisplay}) to cast your ballot. Voter IDs are obtained offline exclusively through our authorized vendors below:
        </p>

        <div className="mt-5 space-y-3">
          {vendors.length === 0 ? (
            <p className="rounded-md border border-border bg-card p-4 text-sm text-muted-foreground">
              No active vendors are currently listed. Please check back shortly.
            </p>
          ) : (
            vendors.map((vendor) => {
              const whatsappDigits = vendor.whatsapp.replace(/[^0-9]/g, "");
              return (
                <div
                  key={vendor.id}
                  className="flex flex-col justify-between gap-3 rounded-md border border-border bg-card p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-semibold text-foreground">{vendor.name}</p>
                    {vendor.location && (
                      <p className="text-xs text-muted-foreground">{vendor.location}</p>
                    )}
                    {vendor.email && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {vendor.email}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {vendor.email && (
                      <a href={`mailto:${vendor.email}`}>
                        <Button variant="outline" size="sm">
                          <Mail className="h-3.5 w-3.5" />
                          Email
                        </Button>
                      </a>
                    )}
                    <a
                      href={`https://wa.me/${whatsappDigits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Button size="sm">
                        <MessageCircle className="h-3.5 w-3.5" />
                        WhatsApp
                      </Button>
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="mt-6 flex flex-col items-center justify-between gap-3 border-t border-border pt-4 sm:flex-row">
          <Link href="/link-voter-id" className="text-sm font-semibold text-primary hover:underline">
            Already have a Voter ID? Link it
          </Link>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
