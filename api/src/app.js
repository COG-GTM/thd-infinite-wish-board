const express = require('express')
const logger = require('morgan')
const cookieParser = require('cookie-parser')
const session = require('cookie-session')
const bodyParser = require('body-parser')
const compression = require('compression')
const errorHandler = require('api-error-handler')
const passport = require('passport')
const LocalStrategy = require('passport-local').Strategy

const index = require('./routes')
const auth = require('./routes/auth')
const wish = require('./routes/wish')
const cors = require('cors')

const app = express()

app.use(compression())

const allowedHosts = ['wishhack.xyz', 'localhost', process.env.corsDomain]
  .filter(Boolean)
  .map(host => host.replace(/^https?:\/\//, '').replace(/[:/].*$/, ''))

app.use(
  cors({
    origin: (reqOrigin, callback) => {
      if (!reqOrigin) {
        return callback(null, true)
      }
      let hostname
      try {
        hostname = new URL(reqOrigin).hostname
      } catch (e) {
        return callback(null, false)
      }
      callback(
        null,
        allowedHosts.some(
          host => hostname === host || hostname.endsWith(`.${host}`)
        )
      )
    },
    credentials: true
  })
)

app.use(logger('dev'))
app.use(bodyParser.json())
app.use(bodyParser.urlencoded({ extended: false }))
app.use(cookieParser())

app.use(session({ keys: [process.env.cookieSigningKey || 'secretkey1'] }))

app.use(passport.initialize())
app.use(passport.session())

const Account = require('./db/Account')

passport.use(new LocalStrategy(Account.authenticate()))

passport.serializeUser(Account.serializeUser())
passport.deserializeUser(Account.deserializeUser())

require('./db/bootstrap-mongoose')

app.use('/', index)
app.use('/auth', auth)
app.use('/wishes', wish)

// catch 404 and forward to error handler
app.use((req, res, next) => {
  var err = new Error('Not Found')
  err.status = 404
  next(err)
})

// error handler
app.use(errorHandler())

if (process.env.NODE_ENV !== 'test') {
  app.set('port', process.env.PORT || 3002)
  const server = app.listen(app.get('port'), function() {
    console.log('Express server listening on port ' + server.address().port)
  })
}

module.exports = app
