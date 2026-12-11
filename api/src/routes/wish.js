const wishRouter = require('express').Router()
const Wish = require('../db/Wish')

wishRouter.MEET = 'meet'
wishRouter.GO = 'go'
wishRouter.HAVE = 'have'
wishRouter.BE = 'be'

wishRouter.WRITABLE_FIELDS = ['child', 'type', 'details', 'sponsor']

const pickWritableFields = body => {
  const fields = {}
  wishRouter.WRITABLE_FIELDS.forEach(field => {
    if (body && body[field] !== undefined) fields[field] = body[field]
  })
  return fields
}

wishRouter.use((req, res, next) => {
  if (!req.isAuthenticated()) {
    return res.status(401).send({ message: 'Unauthorized' })
  }
  next()
})

wishRouter.today = () => {
  return new Date()
}

wishRouter.getDefaultDateRange = date => {
  const year = (() => {
    if (date.getMonth() === 0) {
      return date.getFullYear() - 1
    } else {
      return date.getFullYear()
    }
  })()

  return [`${year}-01-01T00:00:00Z`, `${year}-12-31T23:59:59Z`]
}

wishRouter
  .route('/')
  .get(async (req, res) => {
    const beginDate = req.query.beginDate
    const endDate = req.query.endDate
    const types = req.query.types
    const sort = req.query.sort

    const query = [{ owner: req.user._id }]
    if (beginDate) {
      query.push({ updatedAt: { $gt: beginDate } })
    }
    if (endDate) {
      query.push({ updatedAt: { $lte: endDate } })
    }

    if (!beginDate && !endDate) {
      const dateRange = wishRouter.getDefaultDateRange(wishRouter.today())
      query.push({ updatedAt: { $gt: dateRange[0] } })
      query.push({ updatedAt: { $lte: dateRange[1] } })
    }

    if (types) {
      const typeArray = types.split(',')
      const typeQuery = []
      typeArray.forEach(t => {
        typeQuery.push({ type: typeArray })
      })
      query.push({ $or: typeQuery })
    }

    const sorter = (() => {
      if (sort === 'asc') {
        return { updatedAt: 1 }
      } else if (sort === 'desc') {
        return { updatedAt: -1 }
      } else {
        return {}
      }
    })()

    const rs = await Wish.find({
      $and: query
    }).sort(sorter)

    if (sort) {
      const groupedWishes = []
      let currentGroup = null
      let prevYear = null
      let prevMonth = null

      function yearMonthMatch(year, month) {
        // probably the first time, so no match
        if (prevYear === null || prevMonth === null) {
          return false
        }
        return prevYear === year && prevMonth === month
      }

      rs.forEach(wish => {
        const year = new Date(wish.updatedAt).getFullYear()
        const month = new Date(wish.updatedAt).getMonth() + 1
        if (!yearMonthMatch(year, month)) {
          if (currentGroup) {
            groupedWishes.push({
              year: prevYear,
              month: prevMonth,
              wishes: currentGroup
            })
          }
          currentGroup = []
          prevYear = year
          prevMonth = month
        }
        currentGroup.push(wish)
      })
      groupedWishes.push({
        year: prevYear,
        month: prevMonth,
        wishes: currentGroup
      })
      res.send(groupedWishes)
    } else {
      res.send(rs)
    }
  })
  .post((req, res) => {
    const wish = new Wish({
      ...pickWritableFields(req.body),
      owner: req.user._id
    })
    wish.save(function(err, wish) {
      if (err) return res.status(422).send(err)
      return res.status(201).send(wish)
    })
  })

wishRouter
  .route('/:id')
  .get((req, res) => {
    Wish.findOne({ _id: req.params.id, owner: req.user._id }, (err, wish) => {
      if (err || !wish)
        return res.status(404).send({ message: 'Wish not found' })
      return res.send(wish)
    })
  })
  .put((req, res) => {
    Wish.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { $set: pickWritableFields(req.body) },
      { new: true, runValidators: true },
      (err, wish) => {
        if (err && err.name !== 'CastError') return res.status(422).send(err)
        if (err || !wish)
          return res.status(404).send({ message: 'Wish not found' })
        return res.status(200).send(wish)
      }
    )
  })
  .delete((req, res) => {
    Wish.findOneAndRemove(
      { _id: req.params.id, owner: req.user._id },
      (err, wish) => {
        if (err || !wish)
          return res.status(404).send({ message: 'Wish not found' })
        const response = {
          message: 'Wish successfully deleted',
          id: wish._id
        }
        return res.status(200).send(response)
      }
    )
  })

module.exports = wishRouter
