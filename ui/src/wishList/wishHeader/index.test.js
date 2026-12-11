import WishHeader from './index'
import React from 'react'
import { shallow } from 'enzyme'
import axios from 'axios'

jest.mock('axios', () => ({
  get: jest.fn(() => Promise.resolve({ status: 200 }))
}))

describe('WishHeader tests', () => {
  it('snapshot', () => {
    const wrapper = shallow(<WishHeader/>)

    expect(wrapper).toMatchSnapshot()
  })

  it('ends the server session before showing the login screen', async () => {
    const expressDomain =
      process.env.REACT_APP_expressDomain || 'http://localhost:3002'
    const assign = jest.fn()
    delete window.location
    window.location = { assign }
    const preventDefault = jest.fn()

    const wrapper = shallow(<WishHeader/>)
    await wrapper.find('a').prop('onClick')({ preventDefault })

    expect(preventDefault).toHaveBeenCalled()
    expect(axios.get).toHaveBeenCalledWith(`${expressDomain}/auth/logout`)
    expect(assign).toHaveBeenCalledWith('/logout')
  })
  it('stays on the page and warns when the logout request fails', async () => {
    axios.get.mockImplementationOnce(() => Promise.reject(new Error('offline')))
    const assign = jest.fn()
    const alert = jest.fn()
    delete window.location
    window.location = { assign }
    window.alert = alert

    const wrapper = shallow(<WishHeader/>)
    await wrapper.find('a').prop('onClick')({ preventDefault: jest.fn() })

    expect(assign).not.toHaveBeenCalled()
    expect(alert).toHaveBeenCalledWith('Sign out failed. Please try again.')
  })
})
