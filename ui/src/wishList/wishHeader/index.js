import React from 'react'
import axios from 'axios'
import makeAWishLogo from '../../assets/images/Logo_MakeWish.png'
import './styles.scss'

const expressDomain =
  process.env.REACT_APP_expressDomain || 'http://localhost:3002'

const signOut = async event => {
  event.preventDefault()
  const response = await axios
    .get(`${expressDomain}/auth/logout`)
    .catch(() => null)
  if (response && response.status === 200) {
    window.location.assign('/logout')
  } else {
    window.alert('Sign out failed. Please try again.')
  }
}

const WishHeader = () => (
  <div id="wishHeader">
    <div className="logo-container">
      <img
        src={makeAWishLogo}
        className="makeAWishLogo"
        alt="make a wish logo"
      />
    </div>
    <div className="user-details">
      <span>Mary</span> |
      <a href="/logout" onClick={signOut}>
        Sign Out
      </a>
    </div>
  </div>
)

export default WishHeader
