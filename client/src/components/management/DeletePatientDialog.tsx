import { useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { TriangleAlert } from 'lucide-react'
import { useDeletePatient } from '@/api/mutations/patients'
import { useMediaQuery } from '@/hooks/use-media-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer'

interface DeletePatientDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  patient: {
    id: number
    firstName: string
    lastName: string
  } | null
}

export function DeletePatientDialog({
  open,
  onOpenChange,
  patient,
}: DeletePatientDialogProps) {
  const deletePatient = useDeletePatient()
  const isDesktop = useMediaQuery('(min-width: 768px)')

  const fullName = patient ? `${patient.firstName} ${patient.lastName}` : ''

  const form = useForm({
    defaultValues: { confirmName: '' },
    onSubmit: async ({ value }) => {
      if (!patient || value.confirmName !== fullName) return
      await deletePatient.mutateAsync(patient.id)
      form.reset()
      onOpenChange(false)
    },
  })

  const [isConfirmed, setIsConfirmed] = useState(false)

  function handleOpenChange(isOpen: boolean) {
    if (!isOpen) {
      form.reset()
      setIsConfirmed(false)
    }
    onOpenChange(isOpen)
  }

  const confirmInput = (
    <form.Field
      name="confirmName"
      validators={{
        onChange: ({ value }) =>
          value.length > 0 && value !== fullName
            ? `Type "${fullName}" exactly to confirm`
            : undefined,
      }}
      listeners={{
        onChange: ({ value }) => setIsConfirmed(value === fullName),
      }}
    >
      {(field) => (
        <div className="space-y-2">
          <Label htmlFor={field.name} className="text-sm text-muted-foreground font-normal">
            Type{' '}
            <span className="font-mono font-semibold text-foreground">{fullName}</span>{' '}
            to confirm:
          </Label>
          <Input
            id={field.name}
            value={field.state.value}
            onBlur={field.handleBlur}
            onChange={(e) => field.handleChange(e.target.value)}
            placeholder={fullName}
            aria-label="Confirm patient name"
          />
          {field.state.meta.isTouched && field.state.meta.errors.length > 0 && (
            <p className="text-sm text-destructive">{field.state.meta.errors.join(', ')}</p>
          )}
        </div>
      )}
    </form.Field>
  )

  if (isDesktop) {
    return (
      <AlertDialog open={open} onOpenChange={handleOpenChange}>
        <AlertDialogContent className="sm:max-w-md">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              e.stopPropagation()
              form.handleSubmit()
            }}
          >
            <AlertDialogHeader>
              <div className="flex items-center gap-3 mb-1">
                <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-destructive/10 shrink-0">
                  <TriangleAlert className="size-5 text-destructive" />
                </div>
                <AlertDialogTitle className="text-destructive text-lg">
                  Delete Patient
                </AlertDialogTitle>
              </div>
              <AlertDialogDescription className="text-sm leading-relaxed">
                This action cannot be undone. Patient{' '}
                <span className="font-semibold text-foreground">{fullName}</span>{' '}
                will be removed from all views and their access code will stop working.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="py-1">{confirmInput}</div>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                type="submit"
                variant="destructive"
                disabled={!isConfirmed || deletePatient.isPending}
              >
                {deletePatient.isPending ? 'Deleting...' : 'Delete Patient'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    )
  }

  return (
    <Drawer open={open} onOpenChange={handleOpenChange}>
      <DrawerContent>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            e.stopPropagation()
            form.handleSubmit()
          }}
        >
          <DrawerHeader className="text-left">
            <DrawerTitle className="text-destructive">Delete Patient</DrawerTitle>
            <DrawerDescription>
              This action cannot be undone. Patient{' '}
              <span className="font-semibold text-foreground">{fullName}</span>{' '}
              will be removed from all views and their access code will stop working.
            </DrawerDescription>
          </DrawerHeader>
          <div className="px-4 py-1">{confirmInput}</div>
          <DrawerFooter className="pt-4">
            <Button
              type="submit"
              variant="destructive"
              disabled={!isConfirmed || deletePatient.isPending}
            >
              {deletePatient.isPending ? 'Deleting...' : 'Delete Patient'}
            </Button>
            <DrawerClose asChild>
              <Button variant="outline">Cancel</Button>
            </DrawerClose>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  )
}
