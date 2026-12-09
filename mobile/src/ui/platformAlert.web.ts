import type { AlertButton } from 'react-native'

// Les confirmations en ligne de Music Room ont une action et Annuler.
export const Alert = {
  alert(title: string, message?: string, buttons?: AlertButton[]) {
    const text = [title, message].filter(Boolean).join('\n\n')
    if (!buttons?.length) {
      window.alert(text)
      return
    }

    const choices = buttons.filter(button => button.style !== 'cancel')
    const cancel = buttons.find(button => button.style === 'cancel')

    // Ne jamais executer une action ambigue ou non confirmee.
    if (choices.length !== 1) {
      window.alert(text)
      return
    }

    const action = choices[0]
    if (window.confirm([text, action.text].filter(Boolean).join('\n\n'))) {
      action.onPress?.()
    } else {
      cancel?.onPress?.()
    }
  }
}
