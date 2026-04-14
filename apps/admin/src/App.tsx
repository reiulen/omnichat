import { Button } from '@chatomni/ui'

function App() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-8 gap-6">
      <div className="text-center space-y-2">
        <h1 className="text-4xl font-bold tracking-tight text-primary">ChatOmni Admin</h1>
        <p className="text-muted-foreground text-lg">Powered by Vite, React, and Tailwind V4</p>
      </div>

      <div className="flex gap-4 p-6 border rounded-lg bg-card shadow-sm">
        <Button size="lg">Primary Action</Button>
        <Button size="lg" variant="secondary">Secondary</Button>
        <Button size="lg" variant="destructive">Destructive</Button>
      </div>
    </div>
  )
}

export default App
