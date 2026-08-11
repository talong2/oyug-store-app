import * as React from "react"

interface NewOrderContextValue {
  open: boolean
  setOpen: (open: boolean) => void
}

const NewOrderContext = React.createContext<NewOrderContextValue | null>(null)

export function NewOrderProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false)
  return (
    <NewOrderContext.Provider value={{ open, setOpen }}>
      {children}
    </NewOrderContext.Provider>
  )
}

export function useNewOrder() {
  const ctx = React.useContext(NewOrderContext)
  if (!ctx) throw new Error("useNewOrder must be used within NewOrderProvider")
  return ctx
}