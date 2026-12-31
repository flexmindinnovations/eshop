'use client';

import { MapPin } from 'lucide-react';
import { useState } from 'react';
import { useBrowserStore } from '../core/browser-store';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { deliveryPincodeStore } from './delivery-pincode';
import { PincodeCheck } from './pincode-check';

/** "Deliver to 560001" in the header. Opens a dialog to change the pincode. */
export function DeliveryLocation() {
  const pincode = useBrowserStore(deliveryPincodeStore);
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button
        variant="ghost"
        className="gap-1.5 px-2 text-left font-normal"
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      >
        <MapPin aria-hidden="true" className="size-5" />
        <span className="flex flex-col leading-tight">
          <span className="text-xs text-foreground-muted">Deliver to</span>{' '}
          <span className="price text-sm font-semibold">
            {pincode ?? 'Add pincode'}
          </span>
        </span>
      </Button>
      <Dialog
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Where should we deliver?"
        description="Enter your pincode to see delivery times across the shop."
      >
        <PincodeCheck />
      </Dialog>
    </>
  );
}
