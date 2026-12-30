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
        className="px-3 text-sm"
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      >
        <MapPin aria-hidden="true" className="size-5" />
        {pincode === null ? (
          <span className="sr-only 2xl:not-sr-only">Add pincode</span>
        ) : (
          <span className="price">
            <span className="sr-only">Deliver to </span>
            {pincode}
          </span>
        )}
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
