import { createContext, useContext, type RefObject } from 'react'
export const PortalContext = createContext<RefObject<HTMLDivElement | null> | undefined>(undefined)
export const usePortalContainer = () => useContext(PortalContext)
