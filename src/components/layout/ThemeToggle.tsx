"use client"

import * as React from "react"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { Button } from "@/components/ui/button"

export function ThemeToggle() {
  const { setTheme, resolvedTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)

  // Avoid hydration mismatch
  React.useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) return <div className="h-11 w-11" />

  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-11 w-11 rounded-xl bg-secondary/50 hover:bg-secondary transition-all"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      {resolvedTheme === "dark" ? (
        <Sun className="h-5 w-5 text-yellow-400 transition-all scale-100 rotate-0" />
      ) : (
        <Moon className="h-5 w-5 text-primary transition-all scale-100 rotate-0" />
      )}
      <span className="sr-only">Toggle theme</span>
    </Button>
  )
}
