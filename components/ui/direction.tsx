"use client"

import * as React from "react"
import * as DirectionPrimitive from "@radix-ui/react-direction"

function DirectionProvider({
  dir,
  direction,
  children,
}: Omit<React.ComponentProps<typeof DirectionPrimitive.DirectionProvider>, "dir"> & {
  dir?: React.ComponentProps<typeof DirectionPrimitive.DirectionProvider>["dir"]
  direction?: React.ComponentProps<typeof DirectionPrimitive.DirectionProvider>["dir"]
}) {
  return (
    <DirectionPrimitive.DirectionProvider dir={direction ?? dir ?? "ltr"}>
      {children}
    </DirectionPrimitive.DirectionProvider>
  )
}

const useDirection = DirectionPrimitive.useDirection

export { DirectionProvider, useDirection }
