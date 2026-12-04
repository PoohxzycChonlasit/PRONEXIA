"use client";

/**
 * Collapsible primitive adapted from shadcn/ui (https://ui.shadcn.com/docs/components/collapsible)
 * Built on @radix-ui/react-collapsible (MIT License).
 */
import * as CollapsiblePrimitive from "@radix-ui/react-collapsible";

const Collapsible = CollapsiblePrimitive.Root;
const CollapsibleTrigger = CollapsiblePrimitive.CollapsibleTrigger;
const CollapsibleContent = CollapsiblePrimitive.CollapsibleContent;

export { Collapsible, CollapsibleTrigger, CollapsibleContent };
