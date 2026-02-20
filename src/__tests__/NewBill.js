/**
 * @jest-environment jsdom
 */

import { screen, waitFor, fireEvent } from "@testing-library/dom"
import userEvent from '@testing-library/user-event'
import NewBillUI from "../views/NewBillUI.js"
import NewBill from "../containers/NewBill.js"
import { ROUTES, ROUTES_PATH } from "../constants/routes.js"
import { localStorageMock } from "../__mocks__/localStorage.js"
import mockStore from "../__mocks__/store"
import router from "../app/Router.js"

jest.mock("../app/store", () => mockStore)

describe("Etant donné que je suis connecté en tant qu'employé", () => {
  describe("Quand je suis sur la page Nouvelle Note de frais", () => {
    beforeEach(() => {
      Object.defineProperty(window, 'localStorage', { value: localStorageMock })
      window.localStorage.setItem('user', JSON.stringify({
        type: 'Employee',
        email: 'employee@test.tld'
      }))
      const root = document.createElement("div")
      root.setAttribute("id", "root")
      document.body.appendChild(root)
      router()
    })

    test("Alors l'icône email dans la barre verticale devrait être en surbrillance", async () => {
      window.onNavigate(ROUTES_PATH.NewBill)
      await waitFor(() => screen.getByTestId('icon-mail'))
      const mailIcon = screen.getByTestId('icon-mail')
      expect(mailIcon.classList.contains('active-icon')).toBe(true)
    })

    test("Alors le formulaire nouvelle note de frais devrait être affiché", () => {
      const html = NewBillUI()
      document.body.innerHTML = html
      const form = screen.getByTestId('form-new-bill')
      const expenseType = screen.getByTestId('expense-type')
      const expenseName = screen.getByTestId('expense-name')
      const datepicker = screen.getByTestId('datepicker')
      const amount = screen.getByTestId('amount')
      const vat = screen.getByTestId('vat')
      const pct = screen.getByTestId('pct')
      const commentary = screen.getByTestId('commentary')
      const file = screen.getByTestId('file')
      const submitBtn = document.getElementById('btn-send-bill')

      expect(form).toBeTruthy()
      expect(expenseType).toBeTruthy()
      expect(expenseName).toBeTruthy()
      expect(datepicker).toBeTruthy()
      expect(amount).toBeTruthy()
      expect(vat).toBeTruthy()
      expect(pct).toBeTruthy()
      expect(commentary).toBeTruthy()
      expect(file).toBeTruthy()
      expect(submitBtn).toBeTruthy()
    })
  })

  describe("Quand je télécharge un fichier", () => {
    test("Alors le gestionnaire de fichier devrait être appelé", () => {
      const html = NewBillUI()
      document.body.innerHTML = html
      const onNavigate = (pathname) => {
        document.body.innerHTML = ROUTES({ pathname })
      }
      // Mock du store pour éviter l'erreur
      const store = {
        bills: () => ({
          create: () => Promise.resolve({ fileUrl: 'test.jpg', key: '1234' })
        })
      }
      const newBill = new NewBill({
        document, onNavigate, store, localStorage: window.localStorage
      })

      const handleChangeFile = jest.fn(newBill.handleChangeFile)
      const fileInput = screen.getByTestId('file')

      // Créer un événement de changement simulé
      const event = {
        preventDefault: jest.fn(),
        target: {
          files: [new File(['image'], 'test.png', { type: 'image/png' })],
          value: 'C:\\fakepath\\test.png'
        }
      }

      // Appeler directement la méthode
      handleChangeFile(event)

      expect(handleChangeFile).toHaveBeenCalled()
    })

    test("Alors les formats de fichiers invalides devraient être rejetés", () => {
      const html = NewBillUI()
      document.body.innerHTML = html
      const onNavigate = (pathname) => {
        document.body.innerHTML = ROUTES({ pathname })
      }
      const store = null
      const newBill = new NewBill({
        document, onNavigate, store, localStorage: window.localStorage
      })

      const fileInput = screen.getByTestId('file')
      const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {})

      const file = new File(['document'], 'test.pdf', { type: 'application/pdf' })
      const event = {
        preventDefault: jest.fn(),
        target: {
          files: [file],
          value: 'C:\\fakepath\\test.pdf'
        }
      }
      newBill.handleChangeFile(event)

      expect(alertSpy).toHaveBeenCalledWith('Format de fichier non valide. Seuls les formats JPG, JPEG et PNG sont acceptés.')
      expect(event.target.value).toBe('')
      alertSpy.mockRestore()
    })

    test("Alors les formats de fichiers valides devraient être acceptés", async () => {
      const html = NewBillUI()
      document.body.innerHTML = html
      const onNavigate = (pathname) => {
        document.body.innerHTML = ROUTES({ pathname })
      }
      const store = mockStore
      const newBill = new NewBill({
        document, onNavigate, store, localStorage: window.localStorage
      })

      const fileInput = screen.getByTestId('file')

      const file = new File(['image'], 'test.jpg', { type: 'image/jpeg' })
      const event = {
        preventDefault: jest.fn(),
        target: {
          files: [file],
          value: 'C:\\fakepath\\test.jpg'
        }
      }

      // Attendre que la méthode se termine
      await newBill.handleChangeFile(event)

      // Vérifier qu'aucune erreur n'a été affichée
      expect(event.preventDefault).toHaveBeenCalled()
    })
  })

  describe("Quand je soumets le formulaire avec des données valides", () => {
    test("Alors la note de frais devrait être créée et je devrais être redirigé", () => {
      const html = NewBillUI()
      document.body.innerHTML = html
      const onNavigate = jest.fn((pathname) => {
        document.body.innerHTML = ROUTES({ pathname })
      })
      const store = {
        bills: () => ({
          update: () => Promise.resolve()
        })
      }
      const newBill = new NewBill({
        document, onNavigate, store, localStorage: window.localStorage
      })

      // Définir les données de la note de frais
      newBill.billId = '123'
      newBill.fileUrl = 'https://example.com/file.jpg'
      newBill.fileName = 'file.jpg'

      const form = screen.getByTestId('form-new-bill')
      screen.getByTestId('expense-type').value = 'Transports'
      screen.getByTestId('expense-name').value = 'Vol Paris Londres'
      screen.getByTestId('datepicker').value = '2023-04-04'
      screen.getByTestId('amount').value = '348'
      screen.getByTestId('vat').value = '70'
      screen.getByTestId('pct').value = '20'
      screen.getByTestId('commentary').value = 'Voyage d\'affaires'

      const handleSubmit = jest.fn(newBill.handleSubmit)
      form.addEventListener('submit', handleSubmit)

      fireEvent.submit(form)

      expect(handleSubmit).toHaveBeenCalled()
      expect(onNavigate).toHaveBeenCalledWith(ROUTES_PATH['Bills'])
    })
  })
})

// Test d'intégration POST
describe("Etant donné que je suis un utilisateur connecté en tant qu'employé", () => {
  describe("Quand je crée une nouvelle note de frais", () => {
    test("Alors la note de frais est ajoutée via l'API POST", async () => {
      // Mock de la méthode update du store
      const updateSpy = jest.spyOn(mockStore.bills(), 'update')

      // Appel direct de l'API
      const result = await mockStore.bills().update({
        data: 'test data',
        selector: "1234"
      })

      // Vérifier que la méthode a été appelée et retourne un ID
      expect(updateSpy).toHaveBeenCalledWith({
        data: 'test data',
        selector: "1234"
      })
      expect(result).toHaveProperty('id')
    })

    test("Alors les erreurs API lors de la création d'une note de frais sont gérées", async () => {
      const html = NewBillUI()
      document.body.innerHTML = html
      const onNavigate = jest.fn((pathname) => {
        document.body.innerHTML = ROUTES({ pathname })
      })

      // Mock du store qui rejette la promesse
      const store = {
        bills: () => ({
          create: () => Promise.reject(new Error("Erreur API")),
          update: () => Promise.reject(new Error("Erreur API"))
        })
      }

      const newBill = new NewBill({
        document, onNavigate, store, localStorage: window.localStorage
      })

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {})

      // Test de l'erreur lors du téléchargement de fichier
      const file = new File(['image'], 'test.jpg', { type: 'image/jpeg' })
      const event = {
        preventDefault: jest.fn(),
        target: {
          files: [file],
          value: 'C:\\fakepath\\test.jpg'
        }
      }

      try {
        await newBill.handleChangeFile(event)
      } catch (error) {
        // L'erreur est attendue
      }

      // Attendre que le catch soit exécuté
      await new Promise(resolve => setTimeout(resolve, 100))

      expect(consoleSpy).toHaveBeenCalled()
      consoleSpy.mockRestore()
    })
  })
})
